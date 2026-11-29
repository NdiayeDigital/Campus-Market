/**
 * API Serverless Endpoint : /api/get-r2-upload-url
 * Génère une URL pré-signée S3 sécurisée pour téléverser directement un fichier vers Cloudflare R2.
 * SÉCURITÉ :
 * - Requiert un jeton Bearer valide d'un compte vendeur ou superadmin actif.
 * - Normalise le dossier cible en minuscules avant contrôle d'accès (anti-contournement par casse).
 * - Bloque image/svg+xml pour les comptes non-superadmin (anti-Stored XSS sur R2).
 */

import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createClient } from '@supabase/supabase-js';
import { parseJsonBody, requireAuthenticatedUser } from './_lib/supabase-auth.js';

let cachedS3Client = null;
function getS3Client() {
    const accountId = process.env.R2_ACCOUNT_ID;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    if (!cachedS3Client && accountId && accessKeyId && secretAccessKey) {
        cachedS3Client = new S3Client({
            region: 'auto',
            endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
            credentials: { accessKeyId, secretAccessKey },
        });
    }
    return cachedS3Client;
}

const SELLER_CONTENT_TYPES = new Set(['image/webp', 'image/jpeg', 'image/png', 'image/gif']);
const SUPERADMIN_EXTRA_TYPES = new Set(['image/svg+xml']);
const RESTRICTED_FOLDERS = new Set(['carousel', 'partners']);

export function createGetR2UploadUrlHandler(deps = {}) {
    const createClientFn = deps.createClientFn || createClient;
    const signUrlFn = deps.signUrlFn || getSignedUrl;
    const getClientFn = deps.getS3ClientFn || getS3Client;

    return async function handler(req, res) {
        if (req.method !== 'POST') {
            res.setHeader('Allow', ['POST']);
            return res.status(405).json({ error: 'Méthode non autorisée. Utilisez POST.' });
        }

        const r2AccountId = process.env.R2_ACCOUNT_ID;
        const r2AccessKeyId = process.env.R2_ACCESS_KEY_ID;
        const r2SecretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
        const r2BucketName = process.env.R2_BUCKET_NAME || 'campus-market-storage';
        const r2PublicUrl = process.env.R2_PUBLIC_URL || process.env.VITE_R2_PUBLIC_URL;

        if (!r2AccountId || !r2AccessKeyId || !r2SecretAccessKey || !r2PublicUrl) {
            return res.status(200).json({
                fallbackToSupabase: true,
                reason: 'Configuration Cloudflare R2 incomplète ou absente sur cet environnement.',
            });
        }

        try {
            const { filename, contentType = 'image/webp', folder = 'products' } = parseJsonBody(req);

            // 1. Authentification + contrôle de rôle vendeur/superadmin
            const authRes = await requireAuthenticatedUser(req, {
                createClientFn,
                allowedRoles: ['vendeur', 'superadmin'],
                forbiddenMessage: 'Accès refusé. Téléversement réservé aux comptes vendeurs certifiés ou SuperAdmin.',
            });
            if (!authRes.ok) {
                return res.status(authRes.status).json({ error: authRes.error });
            }

            const isSuperAdmin = authRes.role === 'superadmin';

            // 2. Contrôle strict du Content-Type (SVG réservé au SuperAdmin uniquement — anti-Stored XSS)
            const isAllowedType =
                SELLER_CONTENT_TYPES.has(contentType) || (isSuperAdmin && SUPERADMIN_EXTRA_TYPES.has(contentType));
            if (!isAllowedType) {
                return res.status(400).json({
                    error: `Format de fichier non autorisé (${contentType}). Seules les images webp, jpeg, png ou gif sont acceptées.`,
                });
            }

            // 3. Normalisation du dossier en minuscules avant contrôle d'accès
            const cleanFolder = String(folder || authRes.userId)
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9_\-\/]/g, '')
                .replace(/^\/+|\/+$/g, '');

            const topFolder = cleanFolder.split('/')[0] || '';
            if (RESTRICTED_FOLDERS.has(topFolder) && !isSuperAdmin) {
                return res.status(403).json({
                    error: 'Accès refusé. Action réservée aux Super Administrateurs.',
                });
            }

            const extMap = {
                'image/webp': 'webp',
                'image/png': 'png',
                'image/gif': 'gif',
                'image/svg+xml': 'svg',
                'image/jpeg': 'jpg',
            };
            const ext = extMap[contentType] || 'jpg';
            const cleanName = filename ? String(filename).replace(/[^a-zA-Z0-9_\-]/g, '') : 'media';
            const safeFolder = cleanFolder || authRes.userId;
            const key = `${safeFolder}/${Date.now()}_${cleanName}.${ext}`;

            const s3 = getClientFn();
            const command = new PutObjectCommand({
                Bucket: r2BucketName,
                Key: key,
                ContentType: contentType,
                CacheControl: 'public, max-age=31536000, immutable',
            });

            const uploadUrl = await signUrlFn(s3, command, { expiresIn: 600 });
            const cleanPublicBase = r2PublicUrl.replace(/\/+$/, '');
            const publicUrl = `${cleanPublicBase}/${key}`;

            return res.status(200).json({
                success: true,
                provider: 'cloudflare-r2',
                uploadUrl,
                publicUrl,
                key,
                headers: {
                    'Content-Type': contentType,
                    'Cache-Control': 'public, max-age=31536000, immutable',
                },
            });
        } catch (err) {
            console.error('[API get-r2-upload-url] Erreur inattendue:', err);
            return res.status(500).json({
                error: `Échec de préparation du téléversement : ${err.message || 'Erreur interne'}`,
                fallbackToSupabase: true,
            });
        }
    };
}

export default createGetR2UploadUrlHandler();
