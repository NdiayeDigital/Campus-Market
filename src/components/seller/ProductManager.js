/**
 * Composant ProductManager (Espace Vendeur - Campus Market UIDT)
 * Gestion complète du catalogue marchand :
 * 1. "Ajouter un produit" : Formulaire 2 colonnes avec Live Preview dynamique à droite sur desktop,
 *    zone de drag & drop photo, input prix avec mention 'FCFA' intégrée, bouton mis en avant.
 * 2. "Mes Articles" : Cartes compactes avec badges de statut (En vente, Vendu, Pause),
 *    actions rapides de modification, mise en pause et suppression.
 * 3. Modal de modification avec prévisualisation immédiate.
 */

import {
    createProduct,
    updateProduct,
    getSellerProducts,
    updateProductStock,
    toggleProductStock,
    deleteProduct,
} from '../../services/product-management.js';
import { compressImage, dataURLtoBlob } from '../../utils/image-compressor.js';
import { CATEGORIES } from '../../services/catalog-service.js';
import { escapeHTML } from '../../utils/security.js';
import { showToast, showConfirm } from '../../utils/notifications.js';
import { shareProduct } from '../../utils/share.js';
import {
    SUBSCRIPTION_PLANS,
    getMaxProductsForPlan,
    computeSubscriptionStatus,
    computePromotionQuota,
    FREE_TRIAL_CONFIG,
} from '../../config/subscription.js';
import { useProductPromotion } from '../../services/quota-service.js';

/**
 * Crée le gestionnaire de catalogue vendeur.
 * @param {Object} props
 * @param {string} props.sellerId - UUID du vendeur
 * @param {boolean} [props.isSuspended=false] - Compte vendeur suspendu
 * @param {string} [props.initialTab='list'] - Onglet initial ('list' | 'add')
 * @param {Function} [props.onProductChanged] - Callback lors d'un ajout, modif ou suppression
 * @returns {HTMLElement}
 */
export function createProductManager({
    sellerId,
    sellerProfile = null,
    isSuspended = false,
    initialTab = 'list',
    initialProducts = [],
    onProductChanged,
    onTabChange,
    onOpenSubscription,
} = {}) {
    const containerEl = document.createElement('div');
    containerEl.className = 'w-full flex flex-col gap-5 view-transition-enter';

    let products = Array.isArray(initialProducts) ? [...initialProducts] : [];
    let isLoading = products.length === 0;
    let activeTab = initialTab; // 'list' | 'add'
    let articleFilter = 'all'; // 'all' | 'active' | 'sold' | 'paused'
    let editingProduct = null;
    let editPhotos = [];

    // =========================================================================
    // MODALE D'ÉDITION SUR DOCUMENT.BODY (PORTAL Z-[80])
    // Résout définitivement les conflits de superposition :
    // - z-[80] au-dessus du header desktop (z-30) : la croix de fermeture est toujours visible
    // - z-[80] au-dessus de la nav mobile (z-50) : le bouton d'enregistrement n'est jamais masqué
    // =========================================================================
    const existingEditModal = typeof document !== 'undefined' ? document.getElementById('edit-product-modal') : null;
    if (existingEditModal?.parentNode) {
        existingEditModal.parentNode.removeChild(existingEditModal);
    }

    const editModal = typeof document !== 'undefined' ? document.createElement('div') : null;
    if (editModal && document.body) {
        editModal.id = 'edit-product-modal';
        editModal.className = 'fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 hidden opacity-0 transition-opacity duration-300';
        editModal.innerHTML = `
            <div class="relative w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[88dvh] sm:max-h-[85vh] animate-popIn">
                <div class="w-12 h-1 bg-slate-300 rounded-full mx-auto sm:hidden mt-2.5"></div>

                <!-- En-tête de la modal sticky au-dessus de tout -->
                <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/95 backdrop-blur-xs shrink-0 sticky top-0 z-10">
                    <div class="flex items-center gap-2">
                        <div class="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-sm shrink-0">
                            <i class="fa-solid fa-pen"></i>
                        </div>
                        <h4 class="font-heading font-bold text-slate-900 text-base">Modifier l'article</h4>
                    </div>
                    <button id="btn-close-edit-modal" type="button" aria-label="Fermer" class="w-9 h-9 flex items-center justify-center rounded-full hover:bg-slate-200 text-slate-500 hover:text-slate-900 min-h-[38px] min-w-[38px] transition-colors cursor-pointer shrink-0">
                        <i class="fa-solid fa-xmark text-sm"></i>
                    </button>
                </div>

                <form id="edit-product-form" class="p-5 overflow-y-auto flex-1 flex flex-col gap-4">
                    <div id="edit-product-error" class="hidden p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-600 font-medium"></div>

                    <!-- Titre -->
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1" for="edit-prod-title">Nom du produit ou plat *</label>
                        <input type="text" id="edit-prod-title" required class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[42px]">
                    </div>

                    <!-- Prix avec mention FCFA, Ancien Prix (Promo) & Stock -->
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1" for="edit-prod-price">Prix vente *</label>
                            <div class="relative">
                                <input type="number" id="edit-prod-price" required min="50" step="50" class="w-full pl-3 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[42px]">
                                <span class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-extrabold text-slate-400 select-none pointer-events-none">FCFA</span>
                            </div>
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1" for="edit-prod-old-price">
                                Prix barré <span class="text-rose-500 font-normal text-[10px]">(Promo)</span>
                            </label>
                            <div class="relative">
                                <input type="number" id="edit-prod-old-price" min="50" step="50" placeholder="Ex: 2000" class="w-full pl-3 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[42px]">
                                <span class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-extrabold text-slate-400 select-none pointer-events-none">FCFA</span>
                            </div>
                            <span id="edit-prod-discount-badge" class="hidden text-[10px] font-bold text-rose-600 mt-1 block"></span>
                        </div>
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1" for="edit-prod-stock">Stock restant</label>
                            <input type="number" id="edit-prod-stock" min="-1" placeholder="-1 = illimité" class="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[42px]">
                        </div>
                    </div>

                    <!-- Catégorie -->
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1" for="edit-prod-category">Catégorie *</label>
                        <select id="edit-prod-category" required class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[42px]">
                            ${CATEGORIES.filter((c) => c.id !== 'all').map((c) => `
                                <option value="${c.id}">${c.label}</option>
                            `).join('')}
                        </select>
                    </div>

                    <!-- Description -->
                    <div>
                        <label class="block text-xs font-bold text-slate-700 mb-1" for="edit-prod-desc">Description</label>
                        <textarea id="edit-prod-desc" rows="2" class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all"></textarea>
                    </div>

                    <!-- Photos de l'article (jusqu'à 3) -->
                    <div>
                        <div class="flex items-center justify-between mb-1.5">
                            <label class="block text-xs font-bold text-slate-700">Photos de l'article (Jusqu'à 3)</label>
                            <span class="text-[11px] font-semibold text-slate-400" id="edit-photos-count-badge">0 / 3 photos</span>
                        </div>
                        <div class="grid grid-cols-3 gap-2.5" id="edit-photos-slots-container"></div>
                        <p class="text-[10px] text-slate-400 mt-1.5">
                            Vous pouvez supprimer une photo ou en ajouter une nouvelle dans les emplacements disponibles.
                        </p>
                    </div>
                </form>

                <!-- Bouton de validation TOUJOURS visible au-dessus de la barre de navigation -->
                <div class="px-5 py-3.5 sm:py-4 border-t border-slate-200/80 bg-white shrink-0 pb-safe shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
                    <button 
                        type="submit" 
                        form="edit-product-form"
                        id="btn-submit-edit-product" 
                        class="w-full py-3.5 bg-primary hover:bg-primary-hover active:scale-[0.99] text-white font-heading font-bold text-xs sm:text-sm rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 min-h-[46px] cursor-pointer"
                    >
                        <i class="fa-solid fa-floppy-disk text-xs"></i>
                        <span>Enregistrer les modifications</span>
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(editModal);
    }

    const renderEditPhotosUI = () => {
        if (!editModal) return;
        const editSlotsContainer = editModal.querySelector('#edit-photos-slots-container');
        const editCountBadge = editModal.querySelector('#edit-photos-count-badge');
        if (!editSlotsContainer) return;

        if (editCountBadge) {
            editCountBadge.textContent = `${editPhotos.length} / 3 photos`;
        }

        editSlotsContainer.innerHTML = [0, 1, 2].map((slotIdx) => {
            const photo = editPhotos[slotIdx];
            if (photo) {
                const imgSrc = photo.compressedDataUrl || photo.previewUrl || photo.url || '/assets/placeholder.webp';
                return `
                    <div class="relative aspect-square rounded-2xl bg-slate-100 border-2 border-primary/40 overflow-hidden shadow-2xs group">
                        <img src="${imgSrc}" alt="Photo ${slotIdx + 1}" class="w-full h-full object-cover">
                        <span class="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md text-[9px] font-black ${slotIdx === 0 ? 'bg-primary text-white shadow-xs' : 'bg-slate-900/75 text-white backdrop-blur-xs'}">
                            ${slotIdx === 0 ? '★ Principale' : `Angle ${slotIdx + 1}`}
                        </span>
                        <button type="button" class="btn-remove-edit-photo absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-rose-600 hover:bg-rose-700 active:scale-90 text-white flex items-center justify-center transition-all shadow-md cursor-pointer" data-slot-index="${slotIdx}" title="Supprimer cette photo">
                            <i class="fa-solid fa-xmark text-[10px]"></i>
                        </button>
                    </div>
                `;
            } else {
                return `
                    <label class="relative aspect-square rounded-2xl border-2 border-dashed border-slate-200 hover:border-primary/60 bg-slate-50/70 hover:bg-slate-50 p-2 flex flex-col items-center justify-center text-center transition-all cursor-pointer group">
                        <input type="file" class="edit-slot-file-input sr-only" accept="image/*" data-slot-index="${slotIdx}">
                        <div class="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-sm mb-1 group-hover:scale-110 transition-transform">
                            <i class="fa-solid fa-camera"></i>
                        </div>
                        <span class="text-[10px] font-bold text-slate-700 leading-tight">${slotIdx === 0 ? 'Principale *' : `Angle ${slotIdx + 1}`}</span>
                        <span class="text-[9px] text-slate-400 mt-0.5">${slotIdx === 0 ? 'Recommandée' : 'Facultatif'}</span>
                    </label>
                `;
            }
        }).join('');

        editSlotsContainer.querySelectorAll('.edit-slot-file-input').forEach((input) => {
            input.addEventListener('change', async (e) => {
                const file = e.target.files?.[0];
                const slotIdx = parseInt(e.target.getAttribute('data-slot-index'), 10) || 0;
                if (file) await processEditFile(file, slotIdx);
            });
        });

        editSlotsContainer.querySelectorAll('.btn-remove-edit-photo').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const slotIdx = parseInt(btn.getAttribute('data-slot-index'), 10);
                removeEditPhoto(slotIdx);
            });
        });
    };

    const processEditFile = async (file, slotIdx) => {
        if (!file) return;

        const isImageMime = file.type && file.type.startsWith('image/');
        const isImageExt = /\.(jpe?g|png|webp|heic|heif|bmp|gif)$/i.test(file.name || '');
        if (!isImageMime && !isImageExt) {
            showToast('Veuillez sélectionner un fichier image valide (JPEG, PNG, WebP).', 'warning');
            return;
        }

        if (file.size > 20 * 1024 * 1024) {
            showToast("L'image sélectionnée est trop volumineuse (max 20 Mo).", 'warning');
            return;
        }

        let instantPreviewUrl = null;
        try {
            instantPreviewUrl = URL.createObjectURL(file);
        } catch {
            instantPreviewUrl = '/assets/placeholder.webp';
        }

        const photoObj = {
            file,
            url: null,
            previewUrl: instantPreviewUrl,
            compressedBlob: null,
            compressedDataUrl: null,
            isExisting: false,
        };

        if (slotIdx >= editPhotos.length) {
            editPhotos.push(photoObj);
        } else {
            editPhotos[slotIdx] = photoObj;
        }
        renderEditPhotosUI();

        try {
            const compressedDataUrl = await compressImage(file, {
                maxWidth: 800,
                maxHeight: 800,
                quality: 0.75,
            });
            const blob = dataURLtoBlob(compressedDataUrl);
            blob._isCompressed = true;
            photoObj.compressedBlob = blob;
            photoObj.compressedDataUrl = compressedDataUrl;
            renderEditPhotosUI();
        } catch (err) {
            console.warn('[ProductManager] Erreur compression modif:', err);
            showToast(err.message || 'Impossible de lire cette photo.', 'warning');
        }
    };

    const removeEditPhoto = (slotIdx) => {
        const photo = editPhotos[slotIdx];
        if (photo?.previewUrl && photo.previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(photo.previewUrl);
        }
        editPhotos.splice(slotIdx, 1);
        renderEditPhotosUI();
    };

    function openEditModal(prod) {
        editingProduct = prod;
        if (!editModal) return;

        editModal.querySelector('#edit-prod-title').value = prod.title || '';
        editModal.querySelector('#edit-prod-price').value = prod.price || '';
        const oldPriceInput = editModal.querySelector('#edit-prod-old-price');
        const discountBadgeEl = editModal.querySelector('#edit-prod-discount-badge');
        if (oldPriceInput) {
            oldPriceInput.value = prod.old_price || '';
            const updateDiscountBadge = () => {
                const currentPrice = Number(editModal.querySelector('#edit-prod-price')?.value || 0);
                const oldPrice = Number(oldPriceInput.value || 0);
                if (oldPrice > currentPrice && currentPrice > 0) {
                    const discount = Math.round(((oldPrice - currentPrice) / oldPrice) * 100);
                    discountBadgeEl.textContent = `🔥 Promo active : -${discount}% (Sale tag)`;
                    discountBadgeEl.classList.remove('hidden');
                } else {
                    discountBadgeEl.textContent = '';
                    discountBadgeEl.classList.add('hidden');
                }
            };
            oldPriceInput.oninput = updateDiscountBadge;
            editModal.querySelector('#edit-prod-price').oninput = updateDiscountBadge;
            updateDiscountBadge();
        }
        editModal.querySelector('#edit-prod-stock').value = prod.stock !== undefined ? prod.stock : -1;
        editModal.querySelector('#edit-prod-category').value = prod.category || 'autres';
        editModal.querySelector('#edit-prod-desc').value = prod.description || '';

        if (Array.isArray(prod.images) && prod.images.length > 0) {
            editPhotos = prod.images.slice(0, 3).map((url) => ({
                url,
                file: null,
                previewUrl: url,
                compressedBlob: null,
                compressedDataUrl: url,
                isExisting: true,
            }));
        } else if (prod.image_url) {
            editPhotos = [{
                url: prod.image_url,
                file: null,
                previewUrl: prod.image_url,
                compressedBlob: null,
                compressedDataUrl: prod.image_url,
                isExisting: true,
            }];
        } else {
            editPhotos = [];
        }

        renderEditPhotosUI();

        if (typeof document !== 'undefined') {
            document.body.style.overflow = 'hidden';
        }
        editModal.classList.remove('hidden');
        requestAnimationFrame(() => editModal.classList.remove('opacity-0'));
    }

    function closeEditModal() {
        if (editModal) {
            editModal.classList.add('opacity-0');
            setTimeout(() => editModal.classList.add('hidden'), 300);
        }
        if (typeof document !== 'undefined') {
            document.body.style.overflow = '';
        }
        editingProduct = null;
        editPhotos.forEach((p) => {
            if (p?.previewUrl && p.previewUrl.startsWith('blob:')) {
                URL.revokeObjectURL(p.previewUrl);
            }
        });
        editPhotos = [];
    }

    if (editModal) {
        const closeEditBtn = editModal.querySelector('#btn-close-edit-modal');
        const editForm = editModal.querySelector('#edit-product-form');
        const editErrorEl = editModal.querySelector('#edit-product-error');
        const editSubmitBtn = editModal.querySelector('#btn-submit-edit-product');

        closeEditBtn?.addEventListener('click', closeEditModal);
        editModal.addEventListener('click', (e) => {
            if (e.target === editModal) closeEditModal();
        });

        editForm?.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!editingProduct) return;

            const title = editModal.querySelector('#edit-prod-title').value.trim();
            const price = editModal.querySelector('#edit-prod-price').value;
            const oldPrice = editModal.querySelector('#edit-prod-old-price')?.value;
            const stock = editModal.querySelector('#edit-prod-stock').value;
            const category = editModal.querySelector('#edit-prod-category').value;
            const description = editModal.querySelector('#edit-prod-desc').value.trim();
            const imageFiles = editPhotos
                .map((p) => p.compressedBlob || p.file || p.url)
                .filter(Boolean);

            editSubmitBtn.disabled = true;
            editSubmitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-xs"></i> Enregistrement...`;
            if (editErrorEl) editErrorEl.classList.add('hidden');

            try {
                await updateProduct({
                    productId: editingProduct.id,
                    sellerId,
                    title,
                    price,
                    old_price: oldPrice,
                    stock,
                    category,
                    description,
                    imageFiles,
                });
                closeEditModal();
                await loadData();
                showToast('Article mis à jour avec succès.', 'success');
                if (typeof onProductChanged === 'function') onProductChanged();
            } catch (err) {
                if (editErrorEl) {
                    editErrorEl.textContent = err.message || 'Erreur de mise à jour.';
                    editErrorEl.classList.remove('hidden');
                }
            } finally {
                editSubmitBtn.disabled = false;
                editSubmitBtn.innerHTML = `<i class="fa-solid fa-floppy-disk text-xs"></i><span>Enregistrer les modifications</span>`;
            }
        });
    }

    containerEl.cleanup = () => {
        if (editModal?.parentNode) {
            editModal.parentNode.removeChild(editModal);
        }
        if (typeof document !== 'undefined') {
            document.body.style.overflow = '';
        }
    };

    const changeActiveTab = (tab) => {
        activeTab = tab;
        if (typeof onTabChange === 'function') {
            onTabChange(tab === 'add' ? 'add-product' : 'products');
        }
        render();
    };

    // Formulaire d'ajout & état dynamique Live Preview (Multi-photos jusqu'à 3)
    let addFormData = {
        title: '',
        price: '',
        old_price: '',
        stock: '10',
        category: '',
        description: '',
        photos: [], // Array de { file, previewUrl, compressedBlob, compressedDataUrl }
        // Getters rétrocompatibles
        get imageFile() {
            return this.photos[0]?.file || null;
        },
        get imagePreviewUrl() {
            return this.photos[0]?.compressedDataUrl || this.photos[0]?.previewUrl || null;
        },
        get compressedBlob() {
            return this.photos[0]?.compressedBlob || null;
        },
    };

    // Calcul dynamique du quota d'articles autorisés selon l'abonnement
    const getQuotaInfo = () => {
        const profile = sellerProfile || {};
        const subStatus = computeSubscriptionStatus(profile);
        const plan = subStatus?.plan?.id || profile?.subscription_plan || 'decouverte';
        const planObj = subStatus?.plan || SUBSCRIPTION_PLANS[plan] || SUBSCRIPTION_PLANS.decouverte;
        const maxAllowed = subStatus?.isSuperAdmin
            ? (subStatus.maxProducts || 10)
            : (subStatus?.maxProducts || Number(profile?.max_products) || getMaxProductsForPlan(plan));
        const count = products.filter((p) => p.stock !== 0 && p.is_active !== false).length;
        const isLimitReached = count >= maxAllowed;
        const percent = Math.min(100, Math.round((count / Math.max(1, maxAllowed)) * 100));
        return { plan, planObj, maxAllowed, count, isLimitReached, percent, subStatus };
    };

    async function loadData() {
        if (products.length === 0) {
            isLoading = true;
            render();
        }
        try {
            const fresh = await getSellerProducts(sellerId);
            if (Array.isArray(fresh)) {
                products = fresh;
            }
        } catch (err) {
            console.error('[ProductManager] Erreur chargement produits:', err);
            if (products.length === 0) {
                products = [];
            }
        } finally {
            isLoading = false;
            render();
        }
    }

    function render() {
        const forSaleCount = products.filter((p) => p.stock !== 0 && !p.is_paused).length;
        const soldCount = products.filter((p) => p.stock === 0).length;
        const pausedCount = products.filter((p) => p.is_paused === true || p.stock === -2).length;
        const { plan, planObj, maxAllowed, count, isLimitReached, percent, subStatus } = getQuotaInfo();

        function renderActiveContent() {
            if (isLoading) return renderSkeleton();
            try {
                return activeTab === 'add'
                    ? renderAddProductView()
                    : renderProductsListView(forSaleCount, soldCount, pausedCount);
            } catch (renderErr) {
                console.error('[ProductManager] Erreur rendu contenu:', renderErr);
                return `
                    <div class="p-6 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs flex flex-col gap-2">
                        <div class="font-bold flex items-center gap-1.5"><i class="fa-solid fa-triangle-exclamation text-rose-600"></i> Une anomalie d'affichage est survenue.</div>
                        <p class="text-rose-700">Détails : ${escapeHTML(renderErr.message || String(renderErr))}</p>
                        <button type="button" onclick="window.location.reload()" class="self-start px-3 py-1.5 bg-rose-600 text-white rounded-lg font-bold hover:bg-rose-700">Actualiser</button>
                    </div>
                `;
            }
        }

        containerEl.innerHTML = `
            <!-- Barre de sous-navigation interne du catalogue avec jauge d'abonnement -->
            <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-3 sm:p-4 flex items-center justify-between gap-3 flex-wrap">
                <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <button 
                        type="button" 
                        id="pm-tab-list" 
                        class="flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all min-h-[42px] cursor-pointer active:scale-95 ${
                            activeTab === 'list'
                                ? 'bg-primary text-white shadow-md shadow-primary/20'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                        }"
                    >
                        <i class="fa-solid fa-boxes-stacked text-xs"></i>
                        <span>Mes Articles</span>
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            activeTab === 'list' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                        }">
                            ${products.length}
                        </span>
                    </button>

                    ${!isSuspended ? `
                        <button 
                            type="button" 
                            id="pm-tab-add" 
                            class="flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all min-h-[42px] cursor-pointer active:scale-95 ${
                                activeTab === 'add'
                                    ? 'bg-primary text-white shadow-xs'
                                    : (isLimitReached ? 'bg-amber-50 text-amber-900 border border-amber-300' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100')
                            }"
                        >
                            <i class="fa-solid ${isLimitReached ? 'fa-lock text-amber-600' : 'fa-plus text-xs'}"></i>
                            <span>${isLimitReached ? `Ajouter (Complet : ${count}/${maxAllowed})` : 'Ajouter un produit'}</span>
                        </button>
                    ` : `
                        <div class="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold border border-rose-200 flex items-center gap-1.5">
                            <i class="fa-solid fa-ban text-[11px]"></i>
                            <span>Ajout bloqué (boutique suspendue)</span>
                        </div>
                    `}
                </div>

                <!-- Pilule de Quota d'Abonnement Stricte (5 Starter / 10 Pro) -->
                <div class="flex items-center gap-2 flex-wrap">
                    <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                        isLimitReached
                            ? 'bg-amber-50 text-amber-950 border-amber-300 shadow-2xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200/80'
                    }">
                        <div class="flex items-center gap-1.5">
                            <i class="fa-solid ${isLimitReached ? 'fa-lock text-amber-600' : 'fa-crown text-amber-500'} text-xs"></i>
                            <span class="font-extrabold">${planObj?.name || 'Pack Découverte'} :</span>
                            <span class="tabular-nums">${count} / ${maxAllowed} produits</span>
                        </div>
                        <span class="text-[10px] font-black px-1.5 py-0.2 rounded-full ${
                            isLimitReached ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 text-slate-700'
                        }">${percent}%</span>
                    </div>

                    ${activeTab === 'add' ? `
                        <button 
                            type="button" 
                            id="pm-btn-cancel-add" 
                            class="text-xs text-slate-500 hover:text-slate-800 font-semibold flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                        >
                            <i class="fa-solid fa-arrow-left text-[11px]"></i>
                            <span>Retour aux articles</span>
                        </button>
                    ` : ''}
                </div>
            </div>

            <!-- Contenu dynamique selon l'onglet actif -->
            ${renderActiveContent()}
        `;

        bindEvents();
    }

    function renderSkeleton() {
        return `
            <div class="flex flex-col gap-3 animate-pulse py-4">
                ${Array(3).fill(0).map(() => `
                    <div class="h-24 bg-slate-100 rounded-2xl w-full border border-slate-200/60"></div>
                `).join('')}
            </div>
        `;
    }

    /**
     * Rendu du formulaire "Ajouter un produit" :
     * Disposition 2 colonnes sur Desktop (Formulaire à gauche, Live Preview à droite).
     */
    function renderAddProductView() {
        const { plan, planObj, maxAllowed, count, isLimitReached, percent, subStatus } = getQuotaInfo();
        const previewTitle = addFormData.title || 'Nom de votre article';
        const rawPrice = Number(addFormData.price || 1500);
        const previewPrice = rawPrice.toLocaleString('fr-FR');
        const selectedCat = CATEGORIES.find((c) => c.id === addFormData.category) || CATEGORIES[1] || { label: 'Restauration' };
        const previewImg = addFormData.imagePreviewUrl || '/assets/placeholder.webp';

        return `
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <!-- Colonne de gauche : Formulaire de saisie -->
                <div class="lg:col-span-7 xl:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 flex flex-col gap-5">
                    <div>
                        <div class="flex items-center justify-between gap-2 flex-wrap">
                            <h3 class="font-heading font-extrabold text-slate-900 text-base sm:text-lg">Nouvelle Annonce</h3>
                            <span class="px-2.5 py-1 rounded-xl text-xs font-bold ${
                                isLimitReached ? 'bg-amber-100 text-amber-950 border border-amber-300' : 'bg-slate-100 text-slate-700'
                            }">
                                ${planObj.name} • ${count} / ${maxAllowed} articles
                            </span>
                        </div>
                        <p class="text-xs text-slate-500 mt-0.5">Remplissez les détails pour publier immédiatement votre article aux étudiants de l'UIDT.</p>
                    </div>

                    ${isLimitReached ? `
                        <!-- Alerte Quota Atteint Stricte -->
                        <div class="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 flex flex-col gap-2.5 shadow-2xs">
                            <div class="flex items-center gap-3">
                                <div class="w-9 h-9 rounded-xl bg-amber-200 text-amber-950 flex items-center justify-center text-sm shrink-0">
                                    <i class="fa-solid fa-layer-group"></i>
                                </div>
                                <div class="min-w-0 flex-1">
                                    <h4 class="font-heading font-extrabold text-sm text-amber-950">
                                        Plafond de catalogue atteint (${count} / ${maxAllowed} produit${maxAllowed > 1 ? 's' : ''})
                                    </h4>
                                    <p class="text-xs text-amber-800">
                                        Votre formule actuelle <strong>${planObj.name} (${maxAllowed} article${maxAllowed > 1 ? 's' : ''} max)</strong> est complète.
                                    </p>
                                </div>
                            </div>
                            <div class="flex items-center justify-between gap-3 border-t border-amber-200/80 pt-2 flex-wrap">
                                <p class="text-xs text-amber-900 leading-relaxed">
                                    ${plan === 'decouverte' || subStatus?.status === 'decouverte'
                                        ? `Le Pack Découverte est limité à 1 article. Passez au <strong>${SUBSCRIPTION_PLANS.starter.name} (${SUBSCRIPTION_PLANS.starter.max_produits} prod. • ${SUBSCRIPTION_PLANS.starter.priceDisplay})</strong> ou <strong>${SUBSCRIPTION_PLANS.pro.name} (${SUBSCRIPTION_PLANS.pro.max_produits} prod. • ${SUBSCRIPTION_PLANS.pro.priceDisplay})</strong> pour publier plus d'articles.`
                                        : (plan === 'starter' || plan === 'pro_legacy'
                                            ? `Passez au <strong>${SUBSCRIPTION_PLANS.pro.name} (${SUBSCRIPTION_PLANS.pro.max_produits} prod. • ${SUBSCRIPTION_PLANS.pro.priceDisplay})</strong> pour publier jusqu'à ${SUBSCRIPTION_PLANS.pro.max_produits} articles.`
                                            : `Vous avez atteint votre quota de ${maxAllowed} articles. Archivez ou supprimez des articles pour en ajouter de nouveaux.`)}
                                </p>
                                ${plan !== 'pro' ? `
                                    <button type="button" class="btn-trigger-subscription px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-heading font-extrabold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95">
                                        <i class="fa-solid fa-arrow-up text-xs"></i>
                                        <span>Augmenter mon quota</span>
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    ` : ''}

                    <div id="add-product-error" class="hidden p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium"></div>

                    <form id="add-product-form" class="flex flex-col gap-4.5">
                        <!-- 1. Multi-photos du produit (3 emplacements) -->
                        <div>
                            <div class="flex items-center justify-between mb-1.5">
                                <label class="block text-xs font-bold text-slate-700">
                                    Photos de l'article <span class="text-primary font-bold">(Jusqu'à 3 photos)</span>
                                </label>
                                <span class="text-[11px] font-semibold text-slate-400" id="add-photos-count-badge">
                                    ${addFormData.photos.length} / 3 photos ajoutées
                                </span>
                            </div>

                            <div class="grid grid-cols-3 gap-2.5 sm:gap-3.5 mb-2" id="add-photos-slots-container">
                                ${[0, 1, 2].map((slotIdx) => {
                                    const photo = addFormData.photos[slotIdx];
                                    if (photo) {
                                        return `
                                            <div class="relative aspect-square rounded-2xl bg-slate-100 border-2 border-primary/40 overflow-hidden shadow-2xs group">
                                                <img src="${photo.compressedDataUrl || photo.previewUrl}" alt="Photo ${slotIdx + 1}" class="w-full h-full object-cover">
                                                <span class="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md text-[9px] font-black ${slotIdx === 0 ? 'bg-primary text-white shadow-xs' : 'bg-slate-900/75 text-white backdrop-blur-xs'}">
                                                    ${slotIdx === 0 ? '★ Principale' : `Angle ${slotIdx + 1}`}
                                                </span>
                                                <button type="button" class="btn-remove-add-photo absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-rose-600 hover:bg-rose-700 active:scale-90 text-white flex items-center justify-center transition-all shadow-md cursor-pointer" data-slot-index="${slotIdx}" title="Supprimer cette photo">
                                                    <i class="fa-solid fa-xmark text-[10px]"></i>
                                                </button>
                                            </div>
                                        `;
                                    } else {
                                        return `
                                            <label class="relative aspect-square rounded-2xl border-2 border-dashed border-slate-200 hover:border-primary/60 bg-slate-50/70 hover:bg-slate-50 p-2 flex flex-col items-center justify-center text-center transition-all cursor-pointer group">
                                                <input type="file" class="add-slot-file-input sr-only" accept="image/*" data-slot-index="${slotIdx}">
                                                <div class="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-sm mb-1 group-hover:scale-110 transition-transform">
                                                    <i class="fa-solid fa-camera"></i>
                                                </div>
                                                <span class="text-[10px] font-bold text-slate-700 leading-tight">${slotIdx === 0 ? 'Principale *' : `Angle ${slotIdx + 1}`}</span>
                                                <span class="text-[9px] text-slate-400 mt-0.5">${slotIdx === 0 ? 'Recommandée' : 'Facultatif'}</span>
                                            </label>
                                        `;
                                    }
                                }).join('')}
                            </div>
                            <p class="text-[10px] text-slate-400">
                                💡 Ajoutez jusqu'à 3 photos pour présenter l'article sous différents angles (vue d'ensemble, détail, emballage).
                            </p>
                        </div>

                        <!-- 2. Nom du produit -->
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1" for="new-prod-title">
                                Nom du produit ou plat *
                            </label>
                            <input 
                                type="text" 
                                id="new-prod-title" 
                                required 
                                value="${escapeHTML(addFormData.title)}"
                                placeholder="Ex: Thiéboudienne Penda Mbaye, Clé USB 32Go, Calculatrice TI..." 
                                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[42px]"
                            >
                        </div>

                        <!-- 3. Prix avec mention 'FCFA' intégrée, Ancien Prix (Promo) & Stock initial -->
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                            <div>
                                <label class="block text-xs font-bold text-slate-700 mb-1" for="new-prod-price">
                                    Prix unitaire *
                                </label>
                                <div class="relative">
                                    <input 
                                        type="number" 
                                        id="new-prod-price" 
                                        required 
                                        min="50" 
                                        step="50" 
                                        value="${addFormData.price}"
                                        placeholder="1500" 
                                        class="w-full pl-3.5 pr-14 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[42px]"
                                    >
                                    <span class="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-extrabold text-slate-400 select-none pointer-events-none">
                                        FCFA
                                    </span>
                                </div>
                            </div>

                            <div>
                                <label class="block text-xs font-bold text-slate-700 mb-1" for="new-prod-old-price">
                                    Prix barré <span class="text-rose-500 font-normal text-[10px]">(Promo)</span>
                                </label>
                                <div class="relative">
                                    <input 
                                        type="number" 
                                        id="new-prod-old-price" 
                                        min="50" 
                                        step="50" 
                                        value="${addFormData.old_price || ''}"
                                        placeholder="Ex: 2000" 
                                        class="w-full pl-3.5 pr-14 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[42px]"
                                    >
                                    <span class="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-extrabold text-slate-400 select-none pointer-events-none">
                                        FCFA
                                    </span>
                                </div>
                            </div>

                            <div>
                                <label class="block text-xs font-bold text-slate-700 mb-1" for="new-prod-stock">
                                    Quantité en stock
                                </label>
                                <input 
                                    type="number" 
                                    id="new-prod-stock" 
                                    value="${addFormData.stock}" 
                                    min="-1" 
                                    placeholder="-1 = illimité" 
                                    class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[42px]"
                                >
                            </div>
                        </div>

                        <!-- 4. Catégorie -->
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1" for="new-prod-category">
                                Catégorie de l'article *
                            </label>
                            <select 
                                id="new-prod-category" 
                                required 
                                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all min-h-[42px] cursor-pointer"
                            >
                                <option value="" disabled ${!addFormData.category ? 'selected' : ''}>— Choisir une catégorie —</option>
                                ${CATEGORIES.filter((c) => c.id !== 'all').map((c) => `
                                    <option value="${c.id}" ${c.id === addFormData.category ? 'selected' : ''}>${c.label}</option>
                                `).join('')}
                            </select>
                        </div>

                        <!-- 5. Description -->
                        <div>
                            <label class="block text-xs font-bold text-slate-700 mb-1" for="new-prod-desc">
                                Description détaillée <span class="text-slate-400 font-normal">(facultatif)</span>
                            </label>
                            <textarea 
                                id="new-prod-desc" 
                                rows="3" 
                                placeholder="Précisez la taille, les ingrédients, la garantie, le pavillon de retrait..." 
                                class="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary focus:outline-none transition-all"
                            >${escapeHTML(addFormData.description)}</textarea>
                        </div>

                        <!-- 6. Bouton principal 'Publier le produit' mis en avant -->
                        <button 
                            type="submit" 
                            id="btn-submit-new-product" 
                            ${isLimitReached ? 'disabled' : ''}
                            class="w-full mt-2 py-3.5 bg-primary hover:bg-primary-hover active:scale-[0.99] text-white font-heading font-bold text-xs sm:text-sm rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 min-h-[48px] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                            <i class="fa-solid ${isLimitReached ? 'fa-lock' : 'fa-check'} text-xs"></i>
                            <span>${isLimitReached ? `Quota atteint (${count}/${maxAllowed}) — Publication verrouillée` : 'Publier le produit sur Campus Market'}</span>
                        </button>
                    </form>
                </div>

                <!-- Colonne de droite (Desktop) : Carte d'aperçu dynamique (Live Preview) -->
                <div class="lg:col-span-5 xl:col-span-5 hidden lg:flex flex-col gap-3.5 sticky top-20">
                    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col gap-4">
                        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div class="flex items-center gap-2">
                                <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                <h4 class="font-heading font-bold text-xs uppercase tracking-wider text-slate-600">Aperçu en direct (Vue Étudiant)</h4>
                            </div>
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Live Preview
                            </span>
                        </div>

                        <!-- Carte produit reproduite fidèlement -->
                        <div class="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden flex flex-col">
                            <div class="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden flex items-center justify-center">
                                <img 
                                    id="live-preview-img" 
                                    src="${previewImg}" 
                                    alt="Aperçu" 
                                    class="w-full h-full object-cover transition-transform duration-300"
                                    onerror="this.onerror=null; this.src='/assets/placeholder.webp';"
                                >
                                ${addFormData.photos.length > 1 ? `
                                    <span id="live-preview-photo-badge" class="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-900/75 text-white backdrop-blur-md shadow-xs flex items-center gap-1">
                                        <i class="fa-solid fa-camera text-[9px]"></i>
                                        <span>${addFormData.photos.length} photos</span>
                                    </span>
                                ` : ''}
                                <span id="live-preview-sale-tag" class="hidden absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-gradient-to-r from-rose-500 via-rose-600 to-amber-500 text-white shadow-md flex items-center gap-1 animate-pulse z-10">
                                    <i class="fa-solid fa-tag text-[9px]"></i>
                                    <span id="live-preview-sale-percent">-0%</span>
                                </span>
                                <div class="absolute top-2.5 right-2.5 flex flex-col items-end gap-0.5">
                                    <span id="live-preview-price" class="px-3 py-1 rounded-full text-xs font-black bg-white/95 text-primary backdrop-blur-md shadow-sm border border-slate-200/80 tabular-nums">
                                        ${previewPrice} F
                                    </span>
                                    <span id="live-preview-old-price" class="hidden text-[10px] text-slate-400 font-bold line-through px-1.5 py-0.2 bg-white/80 rounded backdrop-blur-xs">
                                    </span>
                                </div>
                                <span id="live-preview-category" class="absolute bottom-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/95 text-slate-800 backdrop-blur-md shadow-xs">
                                    ${escapeHTML(selectedCat.label)}
                                </span>
                            </div>

                            <div class="p-4 flex flex-col gap-2.5">
                                <h4 id="live-preview-title" class="font-heading font-bold text-sm text-slate-900 truncate">
                                    ${escapeHTML(previewTitle)}
                                </h4>

                                <div class="flex items-center justify-between text-xs text-slate-500">
                                    <span class="flex items-center gap-1.5 truncate">
                                        <i class="fa-solid fa-store text-[10px] text-slate-400"></i>
                                        <span>Votre Boutique • UIDT</span>
                                    </span>
                                    <span id="live-preview-stock-badge" class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        En stock
                                    </span>
                                </div>

                                <div class="pt-3 border-t border-slate-100 mt-1 flex items-center justify-between">
                                    <span class="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                                        <i class="fa-solid fa-truck-fast text-primary"></i> Livraison campus
                                    </span>
                                    <span class="px-3 py-1 bg-primary text-white text-[11px] font-bold rounded-lg pointer-events-none">
                                        Ajouter au panier
                                    </span>
                                </div>
                            </div>
                        </div>

                        <p class="text-[11px] text-slate-400 text-center leading-relaxed">
                            Cet aperçu montre exactement le rendu de votre annonce tel qu'il apparaîtra aux étudiants dans le catalogue.
                        </p>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Rendu de la liste "Mes Articles" sous forme de cartes compactes avec badges de statut :
     * En vente, Vendu, Pause.
     */
    function renderProductsListView(forSaleCount, soldCount, pausedCount) {
        if (products.length === 0) {
            return `
                <div class="p-8 sm:p-12 text-center bg-gradient-to-br from-blue-50/60 via-white to-amber-50/40 rounded-3xl border border-primary/20 shadow-card my-2 relative overflow-hidden">
                    <div class="w-16 h-16 rounded-2xl bg-gradient-to-tr from-primary to-blue-500 text-white flex items-center justify-center text-2xl mx-auto mb-4 shadow-lg shadow-primary/25">
                        <i class="fa-solid fa-boxes-stacked"></i>
                    </div>
                    <span class="px-3 py-1 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-900 border border-amber-200 inline-block mb-2">
                        Boutique prête aux ventes
                    </span>
                    <h4 class="font-heading font-extrabold text-slate-900 text-lg sm:text-xl mb-1.5">Votre catalogue est encore vide</h4>
                    <p class="text-xs sm:text-sm text-slate-600 max-w-md mx-auto mb-6 leading-relaxed">
                        Publiez votre premier article en moins de 30 secondes avec photo, prix en FCFA et stock pour commencer à recevoir des commandes des étudiants de l'UIDT.
                    </p>
                    ${!isSuspended ? `
                        <button type="button" id="btn-empty-add-product" class="px-6 py-3 bg-gradient-to-r from-primary to-blue-600 hover:from-primary-dark hover:to-primary active:scale-95 text-white text-xs sm:text-sm font-heading font-extrabold rounded-xl shadow-lg shadow-primary/30 transition-all inline-flex items-center gap-2 min-h-[46px] cursor-pointer">
                            <i class="fa-solid fa-plus text-xs"></i>
                            <span>Publier mon premier article</span>
                        </button>
                    ` : ''}
                </div>
            `;
        }

        const { plan, planObj, maxAllowed, count, isLimitReached, percent, subStatus } = getQuotaInfo();
        const promoQuota = computePromotionQuota(sellerProfile || subStatus?.plan);
        const filtered = products.filter((prod) => {
            const isSold = prod.stock === 0;
            const isPaused = prod.is_paused === true || prod.stock === -2;
            if (articleFilter === 'active') return !isSold && !isPaused;
            if (articleFilter === 'sold') return isSold;
            if (articleFilter === 'paused') return isPaused;
            return true;
        });

        return `
            <div class="flex flex-col gap-4">
                <!-- Bannière Quota Promotion Produit (FR-Offres Vendeurs) -->
                ${promoQuota.allowed ? `
                    <div class="p-3.5 rounded-2xl ${
                        promoQuota.remaining > 0
                            ? 'bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50/50 border border-amber-200/90 shadow-2xs'
                            : 'bg-slate-50 border border-slate-200/90'
                    } flex items-center justify-between gap-3 flex-wrap">
                        <div class="flex items-center gap-3">
                            <div class="w-9 h-9 rounded-xl ${
                                promoQuota.remaining > 0
                                    ? 'bg-gradient-to-tr from-amber-500 to-rose-500 text-white shadow-xs'
                                    : 'bg-slate-200 text-slate-600'
                            } flex items-center justify-center text-sm shrink-0">
                                <i class="fa-solid fa-fire"></i>
                            </div>
                            <div class="min-w-0">
                                <h4 class="font-heading font-extrabold text-xs sm:text-sm ${
                                    promoQuota.remaining > 0 ? 'text-amber-950' : 'text-slate-800'
                                }">
                                    ${promoQuota.counterText}
                                </h4>
                                <p class="text-[11px] ${
                                    promoQuota.remaining > 0 ? 'text-amber-800' : 'text-slate-500'
                                }">
                                    ${promoQuota.remaining > 0 
                                        ? "Choisissez un produit et mettez-le en avant 7 jours (badge « Promo » + priorité dans les recherches)."
                                        : "Toute promotion activée est consommée pour sa période et valable 7 jours."}
                                </p>
                            </div>
                        </div>
                    </div>
                ` : `
                    <div class="p-3.5 rounded-2xl bg-gradient-to-r from-indigo-50/80 via-blue-50/60 to-purple-50/40 border border-indigo-100 flex items-center justify-between gap-3 flex-wrap shadow-2xs">
                        <div class="flex items-center gap-3">
                            <div class="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center text-sm shrink-0 shadow-xs">
                                <i class="fa-solid fa-fire text-amber-300"></i>
                            </div>
                            <div>
                                <h4 class="font-heading font-extrabold text-xs sm:text-sm text-indigo-950">
                                    Mise en avant 7 jours de produit
                                </h4>
                                <p class="text-[11px] text-indigo-700">
                                    ${promoQuota.counterText}
                                </p>
                            </div>
                        </div>
                        <button type="button" class="btn-trigger-subscription px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5">
                            <i class="fa-solid fa-crown text-[10px]"></i>
                            <span>Découvrir les offres</span>
                        </button>
                    </div>
                `}

                <!-- Filtres pills de statut d'articles -->
                <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    <button type="button" data-article-filter="all" class="px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap min-h-[38px] cursor-pointer active:scale-95 ${
                        articleFilter === 'all'
                            ? 'bg-primary text-white shadow-xs'
                            : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50'
                    }">
                        Tous (${products.length})
                    </button>
                    <button type="button" data-article-filter="active" class="px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap min-h-[38px] cursor-pointer active:scale-95 ${
                        articleFilter === 'active'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-white text-emerald-800 border border-emerald-200 hover:bg-emerald-50'
                    }">
                        En vente (${forSaleCount})
                    </button>
                    <button type="button" data-article-filter="sold" class="px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap min-h-[38px] cursor-pointer active:scale-95 ${
                        articleFilter === 'sold'
                            ? 'bg-rose-600 text-white shadow-xs'
                            : 'bg-white text-rose-800 border border-rose-200 hover:bg-rose-50'
                    }">
                        Vendu (${soldCount})
                    </button>
                    <button type="button" data-article-filter="paused" class="px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap min-h-[38px] cursor-pointer active:scale-95 ${
                        articleFilter === 'paused'
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'bg-white text-amber-800 border border-amber-200 hover:bg-amber-50'
                    }">
                        Pause (${pausedCount})
                    </button>
                </div>

                <!-- Liste des articles sous forme de cartes compactes -->
                ${filtered.length === 0 ? `
                    <div class="p-8 text-center bg-white rounded-2xl border border-slate-200/80 text-xs text-slate-400">
                        Aucun article ne correspond à ce filtre.
                    </div>
                ` : `
                    <div class="flex flex-col gap-3">
                        ${filtered.map((prod) => {
                            const isSold = prod.stock === 0;
                            const isPaused = prod.is_paused === true || prod.stock === -2;
                            const isPromoted = Boolean(prod.is_promoted && (!prod.promoted_until || new Date(prod.promoted_until) > new Date()));
                            const rawImg = prod.image_url;
                            const safeImg = (rawImg && rawImg.includes('photo-1611591475823-3882f0592965'))
                                ? 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=600&auto=format&fit=crop&q=80'
                                : rawImg;

                            // Badges de statut & alertes de stock (Les admins marchands ne sont jamais masqués par quota)
                            const isSuperAdminSeller = subStatus?.isSuperAdmin || sellerProfile?.role === 'superadmin';
                            const isMaskedQuota = !isSuperAdminSeller && (prod.quota_status === 'masqué_quota' || prod.is_active === false);
                            let statusBadge = '';
                            if (isMaskedQuota) {
                                statusBadge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 flex items-center gap-1"><i class="fa-solid fa-lock text-[9px]"></i> Masqué (Quota)</span>`;
                            } else if (isSold) {
                                statusBadge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">Vendu</span>`;
                            } else if (isPaused) {
                                statusBadge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">Pause</span>`;
                            } else {
                                statusBadge = `<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">En vente</span>`;
                            }

                            let promoBadge = '';
                            if (isPromoted) {
                                promoBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-2xs flex items-center gap-1"><i class="fa-solid fa-fire text-[9px] text-amber-200"></i> Promo (7j)</span>`;
                            }

                            let saleTagBadge = '';
                            if (prod.old_price && Number(prod.old_price) > Number(prod.price)) {
                                const discount = Math.round(((Number(prod.old_price) - Number(prod.price)) / Number(prod.old_price)) * 100);
                                if (discount > 0) {
                                    saleTagBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-gradient-to-r from-rose-500 via-rose-600 to-amber-500 text-white shadow-2xs flex items-center gap-1 animate-pulse"><i class="fa-solid fa-tag text-[9px]"></i> -${discount}%</span>`;
                                }
                            }

                            let stockAlertBadge = '';
                            if (prod.stock === 0) {
                                stockAlertBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1"><i class="fa-solid fa-circle-exclamation text-[9px]"></i> Épuisé</span>`;
                            } else if (prod.stock > 0 && prod.stock <= 2) {
                                stockAlertBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-800 border border-amber-300 flex items-center gap-1 animate-pulse"><i class="fa-solid fa-triangle-exclamation text-[9px]"></i> Stock faible (${prod.stock})</span>`;
                            } else if (prod.stock > 2) {
                                stockAlertBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Stock : ${prod.stock}</span>`;
                            } else {
                                stockAlertBadge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">Illimité</span>`;
                            }

                            return `
                                <div class="bg-white border border-slate-200/80 hover:border-slate-300 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-xs hover:shadow-card transition-all">
                                    <!-- Vignette carrée w-20 h-20 object-cover + Métadonnées au centre -->
                                    <div class="flex items-center gap-3.5 min-w-0 flex-1">
                                        <div class="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 border border-slate-100 shrink-0 flex items-center justify-center relative">
                                            ${safeImg ? `
                                                <img 
                                                    src="${escapeHTML(safeImg)}" 
                                                    alt="${escapeHTML(prod.title)}" 
                                                    loading="lazy"
                                                    class="w-full h-full object-cover"
                                                    onerror="this.onerror=null; this.src='/assets/placeholder.webp';"
                                                >
                                            ` : `
                                                <i class="fa-solid ${escapeHTML(prod.icon || 'fa-box')} text-xl text-primary/60"></i>
                                            `}
                                        </div>

                                        <div class="flex-1 min-w-0">
                                            <div class="flex items-center gap-2 flex-wrap">
                                                <h4 class="font-heading font-bold text-slate-900 text-sm truncate leading-snug" title="${escapeHTML(prod.title)}">
                                                    ${escapeHTML(prod.title)}
                                                </h4>
                                                ${statusBadge}
                                                ${saleTagBadge}
                                                ${promoBadge}
                                                ${stockAlertBadge}
                                            </div>

                                            <div class="flex items-center gap-2 mt-1.5 flex-wrap">
                                                <span class="font-heading font-extrabold text-sm sm:text-base text-primary tabular-nums">
                                                    ${Number(prod.price).toLocaleString('fr-FR')} FCFA
                                                </span>
                                                ${prod.old_price && Number(prod.old_price) > Number(prod.price) ? `
                                                    <span class="text-xs text-slate-400 line-through tabular-nums">
                                                        ${Number(prod.old_price).toLocaleString('fr-FR')} F
                                                    </span>
                                                ` : ''}
                                                <span class="text-slate-300">•</span>
                                                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                                                    ${escapeHTML(prod.category || 'Général')}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <!-- Contrôle rapide du stock Stepper + Actions (Boutons tactiles min-h-[44px]) -->
                                    <div class="flex items-center gap-2 self-end sm:self-center border-t sm:border-t-0 border-slate-100 pt-2.5 sm:pt-0 w-full sm:w-auto justify-end flex-wrap">
                                        <!-- Stepper Rapide de Stock [-] [qty] [+] -->
                                        ${prod.stock !== -1 ? `
                                            <div class="flex items-center gap-1 bg-slate-100/90 rounded-xl p-1 border border-slate-200/80 mr-1" title="Ajuster rapidement la quantité en stock">
                                                <button 
                                                    type="button" 
                                                    data-action="quick-stock-dec" 
                                                    data-id="${prod.id}" 
                                                    data-current="${prod.stock}" 
                                                    title="Diminuer stock" 
                                                    class="w-8 h-8 rounded-lg bg-white hover:bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-bold transition-all shadow-xs active:scale-90 cursor-pointer min-h-[32px] min-w-[32px]"
                                                >
                                                    <i class="fa-solid fa-minus text-[10px]"></i>
                                                </button>
                                                <span class="px-2 font-heading font-extrabold text-xs text-slate-900 tabular-nums min-w-[28px] text-center">
                                                    ${prod.stock > 0 ? prod.stock : '0'}
                                                </span>
                                                <button 
                                                    type="button" 
                                                    data-action="quick-stock-inc" 
                                                    data-id="${prod.id}" 
                                                    data-current="${prod.stock}" 
                                                    title="Augmenter stock" 
                                                    class="w-8 h-8 rounded-lg bg-white hover:bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-bold transition-all shadow-xs active:scale-90 cursor-pointer min-h-[32px] min-w-[32px]"
                                                >
                                                    <i class="fa-solid fa-plus text-[10px]"></i>
                                                </button>
                                            </div>
                                        ` : ''}

                                        <button 
                                            type="button" 
                                            data-action="share" 
                                            data-id="${prod.id}" 
                                            title="Partager cet article (Lien & WhatsApp)"
                                            class="w-11 h-11 flex items-center justify-center rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 hover:text-emerald-700 hover:border-emerald-300 text-xs font-bold transition-all min-h-[44px] min-w-[44px] active:scale-95 cursor-pointer shadow-xs"
                                        >
                                            <i class="fa-solid fa-share-nodes text-xs"></i>
                                        </button>

                                        <!-- Bouton Mettre en avant / Badge Promo (FR-Offres Vendeurs) -->
                                        ${!isSold && !isPaused && !isMaskedQuota ? (
                                            isPromoted ? `
                                                <span class="px-3 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold flex items-center gap-1.5 shadow-2xs" title="Mis en avant pendant 7 jours">
                                                    <i class="fa-solid fa-fire text-amber-500 text-xs"></i>
                                                    <span class="hidden sm:inline">En Promo</span>
                                                </span>
                                            ` : `
                                                <button 
                                                    type="button" 
                                                    data-action="promote-product" 
                                                    data-id="${prod.id}" 
                                                    title="Mettre en avant ce produit pendant 7 jours"
                                                    class="px-3 py-2 rounded-xl border border-amber-300 bg-amber-50/90 hover:bg-amber-100 text-amber-900 text-xs font-bold transition-all min-h-[44px] flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-xs"
                                                >
                                                    <i class="fa-solid fa-fire text-amber-600 text-xs"></i>
                                                    <span>Promouvoir</span>
                                                </button>
                                            `
                                        ) : ''}

                                        <button 
                                            type="button" 
                                            data-action="edit" 
                                            data-id="${prod.id}" 
                                            title="Modifier l'article"
                                            class="px-3.5 py-2 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all min-h-[44px] flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-xs"
                                        >
                                            <i class="fa-solid fa-pen text-xs text-primary"></i>
                                            <span>Modifier</span>
                                        </button>

                                        <button 
                                            type="button" 
                                            data-action="toggle-stock" 
                                            data-id="${prod.id}" 
                                            data-stock="${prod.stock}"
                                            title="${isSold ? 'Remettre en stock' : 'Mettre en pause / rupture'}"
                                            class="px-3 py-2 rounded-xl border text-xs font-bold transition-all min-h-[44px] flex items-center gap-1.5 active:scale-95 cursor-pointer shadow-xs ${
                                                isSold 
                                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100' 
                                                    : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                            }"
                                        >
                                            <i class="fa-solid ${isSold ? 'fa-rotate-left' : 'fa-pause'} text-xs"></i>
                                            <span>${isSold ? 'Réappro' : 'Pause'}</span>
                                        </button>

                                        <button 
                                            type="button" 
                                            data-action="delete" 
                                            data-id="${prod.id}" 
                                            title="Supprimer définitivement"
                                            class="w-11 h-11 flex items-center justify-center rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors min-h-[44px] min-w-[44px] active:scale-95 cursor-pointer"
                                        >
                                            <i class="fa-solid fa-trash-can text-xs"></i>
                                        </button>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `}
            </div>
        `;
    }



    function bindEvents() {
        // 1. Bascule d'onglets internes (Mes Articles / Ajouter un produit)
        containerEl.querySelector('#pm-tab-list')?.addEventListener('click', () => {
            changeActiveTab('list');
        });

        containerEl.querySelector('#pm-tab-add')?.addEventListener('click', () => {
            if (isSuspended) {
                showToast("Action bloquée : votre boutique est suspendue.", 'warning');
                return;
            }
            changeActiveTab('add');
        });

        containerEl.querySelector('#pm-btn-cancel-add')?.addEventListener('click', () => {
            changeActiveTab('list');
        });

        containerEl.querySelector('#btn-empty-add-product')?.addEventListener('click', () => {
            changeActiveTab('add');
        });

        // 2. Filtres par statut d'articles (Tous, En vente, Vendu, Pause)
        containerEl.querySelectorAll('button[data-article-filter]').forEach((btn) => {
            btn.addEventListener('click', () => {
                articleFilter = btn.getAttribute('data-article-filter') || 'all';
                render();
            });
        });

        // 3. Interactions formulaire "Ajouter un produit" & Live Preview
        if (activeTab === 'add') {
            const addSlotsContainer = containerEl.querySelector('#add-photos-slots-container');
            const addPhotosCountBadge = containerEl.querySelector('#add-photos-count-badge');
            const titleInput = containerEl.querySelector('#new-prod-title');
            const priceInput = containerEl.querySelector('#new-prod-price');
            const oldPriceInput = containerEl.querySelector('#new-prod-old-price');
            const stockInput = containerEl.querySelector('#new-prod-stock');
            const catSelect = containerEl.querySelector('#new-prod-category');
            const descInput = containerEl.querySelector('#new-prod-desc');
            const form = containerEl.querySelector('#add-product-form');
            const submitBtn = containerEl.querySelector('#btn-submit-new-product');
            const errorEl = containerEl.querySelector('#add-product-error');

            const liveTitle = containerEl.querySelector('#live-preview-title');
            const livePrice = containerEl.querySelector('#live-preview-price');
            const liveOldPrice = containerEl.querySelector('#live-preview-old-price');
            const liveSaleTag = containerEl.querySelector('#live-preview-sale-tag');
            const liveSalePercent = containerEl.querySelector('#live-preview-sale-percent');
            const liveCategory = containerEl.querySelector('#live-preview-category');
            const liveImg = containerEl.querySelector('#live-preview-img');
            const livePreviewContainer = liveImg?.parentElement;

            // Mise à jour synchrone de l'aperçu dynamique
            const updateLivePreview = () => {
                if (liveTitle && titleInput) {
                    liveTitle.textContent = titleInput.value.trim() || 'Nom de votre article';
                }
                const numPrice = Number(priceInput?.value || 0);
                const numOldPrice = Number(oldPriceInput?.value || 0);

                if (livePrice && priceInput) {
                    livePrice.textContent = `${numPrice.toLocaleString('fr-FR')} F`;
                }

                if (numOldPrice > numPrice && numPrice > 0) {
                    const discount = Math.round(((numOldPrice - numPrice) / numOldPrice) * 100);
                    if (liveSaleTag && liveSalePercent) {
                        liveSalePercent.textContent = `-${discount}%`;
                        liveSaleTag.classList.remove('hidden');
                    }
                    if (liveOldPrice) {
                        liveOldPrice.textContent = `${numOldPrice.toLocaleString('fr-FR')} F`;
                        liveOldPrice.classList.remove('hidden');
                    }
                } else {
                    if (liveSaleTag) liveSaleTag.classList.add('hidden');
                    if (liveOldPrice) liveOldPrice.classList.add('hidden');
                }

                if (liveCategory && catSelect) {
                    const selOpt = catSelect.options[catSelect.selectedIndex];
                    if (selOpt) liveCategory.textContent = selOpt.text;
                }
            };

            titleInput?.addEventListener('input', (e) => {
                addFormData.title = e.target.value;
                updateLivePreview();
            });

            priceInput?.addEventListener('input', (e) => {
                addFormData.price = e.target.value;
                updateLivePreview();
            });

            oldPriceInput?.addEventListener('input', (e) => {
                addFormData.old_price = e.target.value;
                updateLivePreview();
            });

            stockInput?.addEventListener('input', (e) => {
                addFormData.stock = e.target.value;
            });

            catSelect?.addEventListener('change', (e) => {
                addFormData.category = e.target.value;
                updateLivePreview();
            });

            descInput?.addEventListener('input', (e) => {
                addFormData.description = e.target.value;
            });

            // Gestion de l'affichage et des interactions des 3 emplacements photos
            const renderAddPhotosUI = () => {
                if (!addSlotsContainer) return;

                if (addPhotosCountBadge) {
                    addPhotosCountBadge.textContent = `${addFormData.photos.length} / 3 photos ajoutées`;
                }

                addSlotsContainer.innerHTML = [0, 1, 2].map((slotIdx) => {
                    const photo = addFormData.photos[slotIdx];
                    if (photo) {
                        return `
                            <div class="relative aspect-square rounded-2xl bg-slate-100 border-2 border-primary/40 overflow-hidden shadow-2xs group">
                                <img src="${photo.compressedDataUrl || photo.previewUrl}" alt="Photo ${slotIdx + 1}" class="w-full h-full object-cover">
                                <span class="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md text-[9px] font-black ${slotIdx === 0 ? 'bg-primary text-white shadow-xs' : 'bg-slate-900/75 text-white backdrop-blur-xs'}">
                                    ${slotIdx === 0 ? '★ Principale' : `Angle ${slotIdx + 1}`}
                                </span>
                                <button type="button" class="btn-remove-add-photo absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-rose-600 hover:bg-rose-700 active:scale-90 text-white flex items-center justify-center transition-all shadow-md cursor-pointer" data-slot-index="${slotIdx}" title="Supprimer cette photo">
                                    <i class="fa-solid fa-xmark text-[10px]"></i>
                                </button>
                            </div>
                        `;
                    } else {
                        return `
                            <label class="relative aspect-square rounded-2xl border-2 border-dashed border-slate-200 hover:border-primary/60 bg-slate-50/70 hover:bg-slate-50 p-2 flex flex-col items-center justify-center text-center transition-all cursor-pointer group">
                                <input type="file" class="add-slot-file-input sr-only" accept="image/*" data-slot-index="${slotIdx}">
                                <div class="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center text-sm mb-1 group-hover:scale-110 transition-transform">
                                    <i class="fa-solid fa-camera"></i>
                                </div>
                                <span class="text-[10px] font-bold text-slate-700 leading-tight">${slotIdx === 0 ? 'Principale *' : `Angle ${slotIdx + 1}`}</span>
                                <span class="text-[9px] text-slate-400 mt-0.5">${slotIdx === 0 ? 'Recommandée' : 'Facultatif'}</span>
                            </label>
                        `;
                    }
                }).join('');

                // Synchronisation Live Preview
                if (liveImg) {
                    liveImg.src = addFormData.photos[0]?.compressedDataUrl || addFormData.photos[0]?.previewUrl || '/assets/placeholder.webp';
                }
                const existingBadge = livePreviewContainer?.querySelector('#live-preview-photo-badge');
                if (addFormData.photos.length > 1) {
                    if (existingBadge) {
                        const span = existingBadge.querySelector('span');
                        if (span) span.textContent = `${addFormData.photos.length} photos`;
                    } else if (livePreviewContainer) {
                        const badgeEl = document.createElement('span');
                        badgeEl.id = 'live-preview-photo-badge';
                        badgeEl.className = 'absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-900/75 text-white backdrop-blur-md shadow-xs flex items-center gap-1';
                        badgeEl.innerHTML = `<i class="fa-solid fa-camera text-[9px]"></i><span>${addFormData.photos.length} photos</span>`;
                        livePreviewContainer.appendChild(badgeEl);
                    }
                } else if (existingBadge) {
                    existingBadge.remove();
                }

                // Écouteurs de sélection de photo
                addSlotsContainer.querySelectorAll('.add-slot-file-input').forEach((input) => {
                    input.addEventListener('change', async (e) => {
                        const file = e.target.files?.[0];
                        const slotIdx = parseInt(e.target.getAttribute('data-slot-index'), 10) || 0;
                        if (file) await processAddFile(file, slotIdx);
                    });
                });

                // Écouteurs de suppression de photo
                addSlotsContainer.querySelectorAll('.btn-remove-add-photo').forEach((btn) => {
                    btn.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const slotIdx = parseInt(btn.getAttribute('data-slot-index'), 10);
                        removeAddPhoto(slotIdx);
                    });
                });
            };

            const processAddFile = async (file, slotIdx) => {
                if (!file) return;

                const isImageMime = file.type && file.type.startsWith('image/');
                const isImageExt = /\.(jpe?g|png|webp|heic|heif|bmp|gif)$/i.test(file.name || '');
                if (!isImageMime && !isImageExt) {
                    showToast('Veuillez sélectionner un fichier image valide (JPEG, PNG, WebP).', 'warning');
                    return;
                }

                if (file.size > 20 * 1024 * 1024) {
                    showToast("L'image sélectionnée est trop volumineuse (max 20 Mo).", 'warning');
                    return;
                }

                let instantPreviewUrl = null;
                try {
                    instantPreviewUrl = URL.createObjectURL(file);
                } catch {
                    instantPreviewUrl = '/assets/placeholder.webp';
                }

                const photoObj = {
                    file,
                    previewUrl: instantPreviewUrl,
                    compressedBlob: null,
                    compressedDataUrl: null,
                };

                if (slotIdx >= addFormData.photos.length) {
                    addFormData.photos.push(photoObj);
                } else {
                    addFormData.photos[slotIdx] = photoObj;
                }
                renderAddPhotosUI();

                try {
                    const compressedDataUrl = await compressImage(file, {
                        maxWidth: 800,
                        maxHeight: 800,
                        quality: 0.75,
                    });
                    const blob = dataURLtoBlob(compressedDataUrl);
                    blob._isCompressed = true;
                    photoObj.compressedBlob = blob;
                    photoObj.compressedDataUrl = compressedDataUrl;
                    renderAddPhotosUI();
                } catch (compressErr) {
                    console.warn('[ProductManager] Erreur compression photo:', compressErr);
                    showToast(compressErr.message || "Impossible d'optimiser cette photo.", 'warning');
                }
            };

            const removeAddPhoto = (slotIdx) => {
                const photo = addFormData.photos[slotIdx];
                if (photo?.previewUrl && photo.previewUrl.startsWith('blob:')) {
                    URL.revokeObjectURL(photo.previewUrl);
                }
                addFormData.photos.splice(slotIdx, 1);
                renderAddPhotosUI();
            };

            // Rendu initial des slots
            renderAddPhotosUI();

            // Soumission du formulaire d'ajout
            form?.addEventListener('submit', async (e) => {
                e.preventDefault();

                const { plan, planObj, maxAllowed, isLimitReached, subStatus } = getQuotaInfo();

                if (isLimitReached) {
                    if (errorEl) {
                        errorEl.textContent = `Limite d'articles atteinte (${products.length}/${maxAllowed} produits). Votre formule (${planObj.name}) ne vous permet pas d'ajouter d'autres articles.`;
                        errorEl.classList.remove('hidden');
                    }
                    showToast(`Limite d'articles atteinte (${products.length}/${maxAllowed} produits).`, 'warning');
                    return;
                }

                const title = titleInput?.value.trim();
                const price = priceInput?.value;
                const oldPrice = oldPriceInput?.value;
                const stock = stockInput?.value;
                const category = catSelect?.value;
                const description = descInput?.value.trim();
                const imageFiles = addFormData.photos
                    .map((p) => p.compressedBlob || p.file)
                    .filter(Boolean);

                if (!title || !price || !category) {
                    if (errorEl) {
                        errorEl.textContent = 'Le nom, le prix et la catégorie de l’article sont obligatoires.';
                        errorEl.classList.remove('hidden');
                    }
                    return;
                }

                submitBtn.disabled = true;
                submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-xs"></i><span>Publication en cours...</span>`;
                if (errorEl) errorEl.classList.add('hidden');

                try {
                    await createProduct({
                        sellerId,
                        title,
                        price,
                        old_price: oldPrice,
                        stock,
                        category,
                        description,
                        imageFiles,
                    });

                    // Libération des URLs Blob
                    addFormData.photos.forEach((p) => {
                        if (p?.previewUrl && p.previewUrl.startsWith('blob:')) {
                            URL.revokeObjectURL(p.previewUrl);
                        }
                    });

                    // Réinitialisation de l'état du formulaire
                    addFormData = {
                        title: '',
                        price: '',
                        old_price: '',
                        stock: '10',
                        category: '',
                        description: '',
                        photos: [],
                        get imageFile() {
                            return this.photos[0]?.file || null;
                        },
                        get imagePreviewUrl() {
                            return this.photos[0]?.compressedDataUrl || this.photos[0]?.previewUrl || null;
                        },
                        get compressedBlob() {
                            return this.photos[0]?.compressedBlob || null;
                        },
                    };
                    if (form) form.reset();
                    renderAddPhotosUI();

                    showToast('Produit publié au catalogue avec succès ! 🎉', 'success');
                    changeActiveTab('list');
                    await loadData();
                    if (typeof onProductChanged === 'function') onProductChanged();
                } catch (err) {
                    if (errorEl) {
                        errorEl.textContent = err.message || "Erreur lors de la publication du produit.";
                        errorEl.classList.remove('hidden');
                    }
                } finally {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = `<i class="fa-solid fa-check text-xs"></i><span>Publier le produit sur Campus Market</span>`;
                }
            });
        }

        // 4. Déclencheurs de souscription / changement de formule
        containerEl.querySelectorAll('.btn-trigger-subscription').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (typeof onOpenSubscription === 'function') {
                    onOpenSubscription();
                } else {
                    window.dispatchEvent(new CustomEvent('open-subscription-modal'));
                }
            });
        });

        // 5. Actions sur les cartes de produits de la liste
        containerEl.querySelectorAll('button[data-action]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const action = btn.getAttribute('data-action');
                const id = btn.getAttribute('data-id');

                if (action === 'promote-product') {
                    const prod = products.find((p) => p.id === id);
                    if (!prod) return;

                    const { plan, planObj, maxAllowed, count, isLimitReached, percent, subStatus } = getQuotaInfo();
                    const promoQuota = computePromotionQuota(sellerProfile || subStatus?.plan);
                    if (!promoQuota.allowed) {
                        showToast("La mise en avant de produit est réservée aux formules Pro (1/mois) et Business (1/semaine).", 'warning');
                        if (typeof onOpenSubscription === 'function') {
                            onOpenSubscription();
                        } else {
                            window.dispatchEvent(new CustomEvent('open-subscription-modal'));
                        }
                        return;
                    }

                    if (!promoQuota.isSuperAdmin && promoQuota.remaining <= 0) {
                        showToast(promoQuota.limitReachedMessage, 'warning');
                        return;
                    }

                    const confirmed = await showConfirm({
                        title: "Promouvoir ce produit ?",
                        message: promoQuota.isSuperAdmin
                            ? `Mettre en avant « ${prod.title} » pendant 7 jours ?\n\nEn tant qu'Admin Marchand, vous pouvez promouvoir autant de produits que vous le souhaitez sans décompte de quota.`
                            : `Mettre en avant « ${prod.title} » pendant 7 jours ?\n\nVotre produit aura le badge « Promo » et apparaîtra en priorité dans le catalogue et sur la page d'accueil.\n\nAttention : une fois consommée, la promotion de cette période ne peut pas être annulée ni remboursée.`,
                        confirmText: "Activer la promotion (7 jours)",
                        cancelText: "Annuler",
                        isDestructive: false,
                        icon: "fa-fire",
                    });

                    if (confirmed) {
                        btn.disabled = true;
                        const originalHTML = btn.innerHTML;
                        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-xs"></i><span>Activation...</span>`;
                        try {
                            const res = await useProductPromotion(id);
                            if (res && res.success === false) {
                                showToast(res.message || "Erreur lors de la promotion du produit.", 'warning');
                                btn.disabled = false;
                                btn.innerHTML = originalHTML;
                            } else {
                                if (sellerProfile) {
                                    sellerProfile.promotions_used_this_period = (Number(sellerProfile.promotions_used_this_period) || 0) + 1;
                                    sellerProfile.promotions_period_start = new Date().toISOString();
                                }
                                showToast(res?.message || "Votre produit est maintenant mis en avant pour 7 jours ! 🔥", 'success');
                                await loadData();
                                if (typeof onProductChanged === 'function') onProductChanged();
                            }
                        } catch (err) {
                            showToast(err.message || "Erreur lors de la promotion du produit.", 'error');
                            btn.disabled = false;
                            btn.innerHTML = originalHTML;
                        }
                    }
                } else if (action === 'share') {
                    const prod = products.find((p) => p.id === id);
                    if (prod) {
                        shareProduct(prod, showToast);
                    }
                } else if (action === 'edit') {
                    const prod = products.find((p) => p.id === id);
                    if (prod) openEditModal(prod);
                } else if (action === 'quick-stock-dec' || action === 'quick-stock-inc') {
                    const currentStock = parseInt(btn.getAttribute('data-current'), 10) || 0;
                    const isInc = action === 'quick-stock-inc';
                    const nextStock = isInc ? currentStock + 1 : Math.max(0, currentStock - 1);
                    btn.disabled = true;
                    try {
                        await updateProductStock(id, nextStock);
                        await loadData();
                        showToast(`Stock ajusté : ${nextStock}`, 'info');
                        if (typeof onProductChanged === 'function') onProductChanged();
                    } catch (err) {
                        showToast(err.message, 'error');
                        btn.disabled = false;
                    }
                } else if (action === 'toggle-stock') {
                    const currentStock = parseInt(btn.getAttribute('data-stock'), 10);
                    btn.disabled = true;
                    try {
                        await toggleProductStock(id, currentStock);
                        await loadData();
                        showToast(`Statut mis à jour : ${currentStock === 0 ? 'En vente' : 'En pause / rupture'}`, 'info');
                        if (typeof onProductChanged === 'function') onProductChanged();
                    } catch (err) {
                        showToast(err.message, 'error');
                        btn.disabled = false;
                    }
                } else if (action === 'delete') {
                    const confirmed = await showConfirm({
                        title: "Supprimer l'article",
                        message: "Voulez-vous vraiment supprimer cet article de votre catalogue ? Cette action est irréversible.",
                        confirmText: "Supprimer définitivement",
                        cancelText: "Annuler",
                        isDestructive: true,
                        icon: "fa-trash-can",
                    });

                    if (confirmed) {
                        btn.disabled = true;
                        try {
                            await deleteProduct(id);
                            await loadData();
                            showToast("Article retiré de votre catalogue.", 'info');
                            if (typeof onProductChanged === 'function') onProductChanged();
                        } catch (err) {
                            showToast(err.message, 'error');
                            btn.disabled = false;
                        }
                    }
                }
            });
        });
    }

    loadData();
    return containerEl;
}

export default createProductManager;
