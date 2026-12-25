(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,"[project]/src/components/HashRedirectGuard.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "HashRedirectGuard",
    ()=>HashRedirectGuard
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$router$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/utils/router.js [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
function HashRedirectGuard() {
    _s();
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRouter"])();
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "HashRedirectGuard.useEffect": ()=>{
            const handleHash = {
                "HashRedirectGuard.useEffect.handleHash": ()=>{
                    const hash = window.location.hash;
                    const search = window.location.search;
                    if (!hash && !search) return;
                    const resolved = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$router$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["resolveRoute"])(hash, search);
                    if (!resolved || !resolved.view) return;
                    if (!hash && !search.includes('shop=') && !search.includes('product=')) {
                        return;
                    }
                    const params = resolved.params || {};
                    switch(resolved.view){
                        case 'product':
                            if (params.productId) {
                                router.replace(`/product/${encodeURIComponent(params.productId)}`);
                            }
                            break;
                        case 'shop':
                            if (params.sellerId) {
                                router.replace(`/shop/${encodeURIComponent(params.sellerId)}`);
                            }
                            break;
                        case 'seller':
                            router.replace(params.subTab ? `/seller?tab=${encodeURIComponent(params.subTab)}` : '/seller');
                            break;
                        case 'admin':
                            router.replace('/admin');
                            break;
                        case 'orders':
                            router.replace('/orders');
                            break;
                        case 'profile':
                            router.replace('/profile');
                            break;
                        case 'housing':
                            router.replace('/housing');
                            break;
                        case 'events':
                            router.replace('/events');
                            break;
                        case 'donations':
                            router.replace('/donations');
                            break;
                        case 'student-ad':
                            router.replace('/student-ad');
                            break;
                        case 'legal':
                            router.replace('/legal');
                            break;
                        default:
                            break;
                    }
                }
            }["HashRedirectGuard.useEffect.handleHash"];
            handleHash();
            window.addEventListener('hashchange', handleHash);
            return ({
                "HashRedirectGuard.useEffect": ()=>window.removeEventListener('hashchange', handleHash)
            })["HashRedirectGuard.useEffect"];
        }
    }["HashRedirectGuard.useEffect"], [
        router
    ]);
    return null;
}
_s(HashRedirectGuard, "vQduR7x+OPXj6PSmJyFnf+hU7bg=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRouter"]
    ];
});
_c = HashRedirectGuard;
var _c;
__turbopack_context__.k.register(_c, "HashRedirectGuard");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/components/auth/BuyerAuthModal.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "BuyerAuthModal",
    ()=>BuyerAuthModal
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/x.mjs [app-client] (ecmascript) <export default as X>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$loader$2d$circle$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Loader2$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/loader-circle.mjs [app-client] (ecmascript) <export default as Loader2>");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/context/AppContext.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$buyer$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/buyer-service.js [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
;
function BuyerAuthModal() {
    _s();
    const { isAuthModalOpen, setAuthModalOpen, refreshProfile } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useApp"])();
    const [mode, setMode] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('login');
    const [email, setEmail] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('');
    const [password, setPassword] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('');
    const [prenom, setPrenom] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('');
    const [nom, setNom] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('');
    const [telephone, setTelephone] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('');
    const [otp, setOtp] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('');
    const [loading, setLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('');
    if (!isAuthModalOpen) return null;
    const handleLogin = async (e)=>{
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$buyer$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["loginBuyer"])({
                email: email.trim(),
                password
            });
            await refreshProfile();
            setAuthModalOpen(false);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Identifiants invalides.');
        } finally{
            setLoading(false);
        }
    };
    const handleRegister = async (e)=>{
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$buyer$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["registerBuyer"])({
                email: email.trim(),
                password,
                prenom: prenom.trim(),
                nom: nom.trim(),
                telephone: telephone.trim()
            });
            setMode('otp');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erreur lors de l’inscription.');
        } finally{
            setLoading(false);
        }
    };
    const handleVerifyOtp = async (e)=>{
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$buyer$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["verifyBuyerOtp"])({
                email: email.trim(),
                token: otp.trim(),
                password,
                registrationData: {
                    prenom: prenom.trim(),
                    nom: nom.trim(),
                    telephone: telephone.trim()
                }
            });
            await refreshProfile();
            setAuthModalOpen(false);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Code OTP invalide.');
        } finally{
            setLoading(false);
        }
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden animate-pop-in",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "px-5 py-4 border-b border-slate-100 flex items-center justify-between",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                            className: "font-heading font-bold text-lg text-slate-900",
                            children: mode === 'login' ? 'Connexion Étudiant' : mode === 'register' ? 'Créer un compte UIDT' : 'Vérification par code OTP'
                        }, void 0, false, {
                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                            lineNumber: 81,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            onClick: ()=>setAuthModalOpen(false),
                            className: "p-1.5 rounded-full text-slate-500 hover:bg-slate-100",
                            "aria-label": "Fermer",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__["X"], {
                                className: "w-5 h-5"
                            }, void 0, false, {
                                fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                lineNumber: 94,
                                columnNumber: 13
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                            lineNumber: 88,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                    lineNumber: 80,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "p-5 space-y-4",
                    children: [
                        error && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium",
                            children: error
                        }, void 0, false, {
                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                            lineNumber: 100,
                            columnNumber: 13
                        }, this),
                        mode === 'login' && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                            onSubmit: handleLogin,
                            className: "space-y-3",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            className: "block text-xs font-semibold text-slate-700 mb-1",
                                            children: "Email UIDT ou personnel"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                            lineNumber: 108,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                            type: "email",
                                            required: true,
                                            value: email,
                                            onChange: (e)=>setEmail(e.target.value),
                                            className: "w-full px-3 py-2 rounded-xl border border-slate-200 text-sm",
                                            placeholder: "prenom.nom@univ-thies.sn"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                            lineNumber: 111,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                    lineNumber: 107,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            className: "block text-xs font-semibold text-slate-700 mb-1",
                                            children: "Mot de passe"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                            lineNumber: 121,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                            type: "password",
                                            required: true,
                                            value: password,
                                            onChange: (e)=>setPassword(e.target.value),
                                            className: "w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                            lineNumber: 124,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                    lineNumber: 120,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    type: "submit",
                                    disabled: loading,
                                    className: "w-full py-2.5 rounded-xl bg-primary text-white text-sm font-semibold flex items-center justify-center gap-2",
                                    children: [
                                        loading && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$loader$2d$circle$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Loader2$3e$__["Loader2"], {
                                            className: "w-4 h-4 animate-spin"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                            lineNumber: 137,
                                            columnNumber: 29
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            children: "Se connecter"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                            lineNumber: 138,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                    lineNumber: 132,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "text-center text-xs text-slate-500",
                                    children: [
                                        "Pas encore de compte ?",
                                        ' ',
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            type: "button",
                                            onClick: ()=>{
                                                setError('');
                                                setMode('register');
                                            },
                                            className: "text-primary font-semibold hover:underline",
                                            children: "S’inscrire"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                            lineNumber: 142,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                    lineNumber: 140,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                            lineNumber: 106,
                            columnNumber: 13
                        }, this),
                        mode === 'register' && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                            onSubmit: handleRegister,
                            className: "space-y-3",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "grid grid-cols-2 gap-2.5",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                            required: true,
                                            value: prenom,
                                            onChange: (e)=>setPrenom(e.target.value),
                                            placeholder: "Prénom",
                                            className: "px-3 py-2 rounded-xl border border-slate-200 text-sm"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                            lineNumber: 159,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                            required: true,
                                            value: nom,
                                            onChange: (e)=>setNom(e.target.value),
                                            placeholder: "Nom",
                                            className: "px-3 py-2 rounded-xl border border-slate-200 text-sm"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                            lineNumber: 166,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                    lineNumber: 158,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                    required: true,
                                    type: "tel",
                                    value: telephone,
                                    onChange: (e)=>setTelephone(e.target.value),
                                    placeholder: "Téléphone (77 ...)",
                                    className: "w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                    lineNumber: 174,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                    required: true,
                                    type: "email",
                                    value: email,
                                    onChange: (e)=>setEmail(e.target.value),
                                    placeholder: "prenom.nom@univ-thies.sn",
                                    className: "w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                    lineNumber: 182,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                    required: true,
                                    type: "password",
                                    minLength: 6,
                                    value: password,
                                    onChange: (e)=>setPassword(e.target.value),
                                    placeholder: "Mot de passe (min 6 car.)",
                                    className: "w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                    lineNumber: 190,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    type: "submit",
                                    disabled: loading,
                                    className: "w-full py-2.5 rounded-xl bg-primary text-white text-sm font-semibold flex items-center justify-center gap-2",
                                    children: [
                                        loading && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$loader$2d$circle$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Loader2$3e$__["Loader2"], {
                                            className: "w-4 h-4 animate-spin"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                            lineNumber: 204,
                                            columnNumber: 29
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            children: "Recevoir le code OTP"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                            lineNumber: 205,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                    lineNumber: 199,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "text-center text-xs text-slate-500",
                                    children: [
                                        "Déjà inscrit ?",
                                        ' ',
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            type: "button",
                                            onClick: ()=>{
                                                setError('');
                                                setMode('login');
                                            },
                                            className: "text-primary font-semibold hover:underline",
                                            children: "Se connecter"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                            lineNumber: 209,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                    lineNumber: 207,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                            lineNumber: 157,
                            columnNumber: 13
                        }, this),
                        mode === 'otp' && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                            onSubmit: handleVerifyOtp,
                            className: "space-y-3",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "text-xs text-slate-600",
                                    children: [
                                        "Un code de confirmation a été envoyé à ",
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("strong", {
                                            children: email
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                            lineNumber: 226,
                                            columnNumber: 56
                                        }, this),
                                        "."
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                    lineNumber: 225,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                    required: true,
                                    value: otp,
                                    onChange: (e)=>setOtp(e.target.value),
                                    placeholder: "Code à 6 chiffres",
                                    className: "w-full px-3 py-2 rounded-xl border border-slate-200 text-center tracking-widest text-base font-bold"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                    lineNumber: 228,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                    type: "submit",
                                    disabled: loading,
                                    className: "w-full py-2.5 rounded-xl bg-primary text-white text-sm font-semibold flex items-center justify-center gap-2",
                                    children: [
                                        loading && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$loader$2d$circle$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Loader2$3e$__["Loader2"], {
                                            className: "w-4 h-4 animate-spin"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                            lineNumber: 240,
                                            columnNumber: 29
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                            children: "Valider mon compte"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                            lineNumber: 241,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                                    lineNumber: 235,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                            lineNumber: 224,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
                    lineNumber: 98,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
            lineNumber: 79,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/auth/BuyerAuthModal.tsx",
        lineNumber: 78,
        columnNumber: 5
    }, this);
}
_s(BuyerAuthModal, "g+L0VlnVzMCEKQTwqzLpMiC9MUQ=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useApp"]
    ];
});
_c = BuyerAuthModal;
var _c;
__turbopack_context__.k.register(_c, "BuyerAuthModal");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/components/cart/CartModal.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "CartModal",
    ()=>CartModal
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/x.mjs [app-client] (ecmascript) <export default as X>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$plus$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Plus$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/plus.mjs [app-client] (ecmascript) <export default as Plus>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$minus$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Minus$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/minus.mjs [app-client] (ecmascript) <export default as Minus>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$trash$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Trash2$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/trash.mjs [app-client] (ecmascript) <export default as Trash2>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$shopping$2d$bag$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ShoppingBag$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/shopping-bag.mjs [app-client] (ecmascript) <export default as ShoppingBag>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$right$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowRight$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/arrow-right.mjs [app-client] (ecmascript) <export default as ArrowRight>");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/context/AppContext.tsx [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
function CartModal() {
    _s();
    const { cart, isCartOpen, setCartOpen, setCheckoutOpen } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useApp"])();
    if (!isCartOpen) return null;
    const handleCheckout = ()=>{
        setCartOpen(false);
        setCheckoutOpen(true);
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "w-full max-w-md bg-white h-full flex flex-col shadow-2xl animate-pop-in",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "px-5 py-4 border-b border-slate-100 flex items-center justify-between",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "flex items-center gap-2",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$shopping$2d$bag$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ShoppingBag$3e$__["ShoppingBag"], {
                                    className: "w-5 h-5 text-primary"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cart/CartModal.tsx",
                                    lineNumber: 21,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                    className: "font-heading font-bold text-lg text-slate-900",
                                    children: [
                                        "Mon Panier (",
                                        cart.count,
                                        ")"
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/cart/CartModal.tsx",
                                    lineNumber: 22,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/cart/CartModal.tsx",
                            lineNumber: 20,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            onClick: ()=>setCartOpen(false),
                            className: "p-2 rounded-full text-slate-500 hover:bg-slate-100",
                            "aria-label": "Fermer le panier",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__["X"], {
                                className: "w-5 h-5"
                            }, void 0, false, {
                                fileName: "[project]/src/components/cart/CartModal.tsx",
                                lineNumber: 32,
                                columnNumber: 13
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/components/cart/CartModal.tsx",
                            lineNumber: 26,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/cart/CartModal.tsx",
                    lineNumber: 19,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex-1 overflow-y-auto p-4 space-y-3",
                    children: cart.cart.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "h-full flex flex-col items-center justify-center text-center px-6 py-12",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$shopping$2d$bag$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ShoppingBag$3e$__["ShoppingBag"], {
                                    className: "w-7 h-7"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cart/CartModal.tsx",
                                    lineNumber: 40,
                                    columnNumber: 17
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/cart/CartModal.tsx",
                                lineNumber: 39,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "font-heading font-semibold text-slate-800",
                                children: "Votre panier est vide"
                            }, void 0, false, {
                                fileName: "[project]/src/components/cart/CartModal.tsx",
                                lineNumber: 42,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-xs text-slate-500 mt-1",
                                children: "Ajoutez des articles ou repas du campus pour commander en chambre."
                            }, void 0, false, {
                                fileName: "[project]/src/components/cart/CartModal.tsx",
                                lineNumber: 43,
                                columnNumber: 15
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/cart/CartModal.tsx",
                        lineNumber: 38,
                        columnNumber: 13
                    }, this) : cart.cart.map((item)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "flex gap-3 p-3 rounded-2xl border border-slate-100 bg-slate-50/50",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                                    src: item.image_url || '/assets/placeholder.webp',
                                    alt: item.title,
                                    className: "w-16 h-16 rounded-xl object-cover shrink-0 bg-white"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cart/CartModal.tsx",
                                    lineNumber: 53,
                                    columnNumber: 17
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "flex-1 min-w-0",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                            className: "font-semibold text-sm text-slate-900 truncate",
                                            children: item.title
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/cart/CartModal.tsx",
                                            lineNumber: 59,
                                            columnNumber: 19
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            className: "text-xs font-bold text-primary mt-0.5",
                                            children: [
                                                Number(item.price || 0).toLocaleString('fr-FR'),
                                                " FCFA"
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/src/components/cart/CartModal.tsx",
                                            lineNumber: 60,
                                            columnNumber: 19
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "mt-2 flex items-center justify-between",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "inline-flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-1.5 py-0.5",
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                            type: "button",
                                                            onClick: ()=>cart.updateQuantity(item.id, item.quantity - 1),
                                                            className: "p-1 text-slate-600 hover:text-primary",
                                                            "aria-label": "Diminuer la quantité",
                                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$minus$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Minus$3e$__["Minus"], {
                                                                className: "w-3.5 h-3.5"
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/components/cart/CartModal.tsx",
                                                                lineNumber: 71,
                                                                columnNumber: 25
                                                            }, this)
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/components/cart/CartModal.tsx",
                                                            lineNumber: 65,
                                                            columnNumber: 23
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                            className: "text-xs font-bold w-5 text-center",
                                                            children: item.quantity
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/components/cart/CartModal.tsx",
                                                            lineNumber: 73,
                                                            columnNumber: 23
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                            type: "button",
                                                            onClick: ()=>cart.updateQuantity(item.id, item.quantity + 1),
                                                            className: "p-1 text-slate-600 hover:text-primary",
                                                            "aria-label": "Augmenter la quantité",
                                                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$plus$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Plus$3e$__["Plus"], {
                                                                className: "w-3.5 h-3.5"
                                                            }, void 0, false, {
                                                                fileName: "[project]/src/components/cart/CartModal.tsx",
                                                                lineNumber: 80,
                                                                columnNumber: 25
                                                            }, this)
                                                        }, void 0, false, {
                                                            fileName: "[project]/src/components/cart/CartModal.tsx",
                                                            lineNumber: 74,
                                                            columnNumber: 23
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/src/components/cart/CartModal.tsx",
                                                    lineNumber: 64,
                                                    columnNumber: 21
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                                    type: "button",
                                                    onClick: ()=>cart.removeItem(item.id),
                                                    className: "p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg",
                                                    "aria-label": "Supprimer",
                                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$trash$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Trash2$3e$__["Trash2"], {
                                                        className: "w-4 h-4"
                                                    }, void 0, false, {
                                                        fileName: "[project]/src/components/cart/CartModal.tsx",
                                                        lineNumber: 89,
                                                        columnNumber: 23
                                                    }, this)
                                                }, void 0, false, {
                                                    fileName: "[project]/src/components/cart/CartModal.tsx",
                                                    lineNumber: 83,
                                                    columnNumber: 21
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/src/components/cart/CartModal.tsx",
                                            lineNumber: 63,
                                            columnNumber: 19
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/cart/CartModal.tsx",
                                    lineNumber: 58,
                                    columnNumber: 17
                                }, this)
                            ]
                        }, item.id, true, {
                            fileName: "[project]/src/components/cart/CartModal.tsx",
                            lineNumber: 49,
                            columnNumber: 15
                        }, this))
                }, void 0, false, {
                    fileName: "[project]/src/components/cart/CartModal.tsx",
                    lineNumber: 36,
                    columnNumber: 9
                }, this),
                cart.cart.length > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "p-4 border-t border-slate-100 bg-white space-y-3 pb-safe",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "flex items-center justify-between",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "text-sm text-slate-600",
                                    children: "Total estimé"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cart/CartModal.tsx",
                                    lineNumber: 101,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "font-heading font-extrabold text-lg text-slate-900",
                                    children: [
                                        cart.total.toLocaleString('fr-FR'),
                                        " FCFA"
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/cart/CartModal.tsx",
                                    lineNumber: 102,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/cart/CartModal.tsx",
                            lineNumber: 100,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            onClick: handleCheckout,
                            className: "w-full py-3 px-4 rounded-xl bg-primary text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-primary-hover transition-colors",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    children: "Passer la commande"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cart/CartModal.tsx",
                                    lineNumber: 111,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$arrow$2d$right$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ArrowRight$3e$__["ArrowRight"], {
                                    className: "w-4 h-4"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cart/CartModal.tsx",
                                    lineNumber: 112,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/cart/CartModal.tsx",
                            lineNumber: 106,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/cart/CartModal.tsx",
                    lineNumber: 99,
                    columnNumber: 11
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/cart/CartModal.tsx",
            lineNumber: 18,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/cart/CartModal.tsx",
        lineNumber: 17,
        columnNumber: 5
    }, this);
}
_s(CartModal, "Xoc2YfL/sqD2ec9N08cmXvk3icM=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useApp"]
    ];
});
_c = CartModal;
var _c;
__turbopack_context__.k.register(_c, "CartModal");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/components/cart/CheckoutModal.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "CheckoutModal",
    ()=>CheckoutModal
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/x.mjs [app-client] (ecmascript) <export default as X>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$circle$2d$check$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__CheckCircle2$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/circle-check.mjs [app-client] (ecmascript) <export default as CheckCircle2>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$loader$2d$circle$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Loader2$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/loader-circle.mjs [app-client] (ecmascript) <export default as Loader2>");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/context/AppContext.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$order$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/src/services/order-service.js [app-client] (ecmascript) <locals>");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
;
function CheckoutModal() {
    _s();
    const { cart, profile, isCheckoutOpen, setCheckoutOpen } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useApp"])();
    const [prenom, setPrenom] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('');
    const [nom, setNom] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('');
    const [telephone, setTelephone] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('');
    const [pavillon, setPavillon] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('');
    const [chambre, setChambre] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('');
    const [paymentMethod, setPaymentMethod] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('cash');
    const [submitting, setSubmitting] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('');
    const [successRef, setSuccessRef] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('');
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "CheckoutModal.useEffect": ()=>{
            if (profile) {
                if (profile.prenom && !prenom) setPrenom(String(profile.prenom));
                if (profile.nom && !nom) setNom(String(profile.nom));
                if (profile.telephone && !telephone) setTelephone(String(profile.telephone));
                if (profile.pavillon && !pavillon) setPavillon(String(profile.pavillon));
                if (profile.chambre && !chambre) setChambre(String(profile.chambre));
            }
        }
    }["CheckoutModal.useEffect"], [
        profile
    ]);
    if (!isCheckoutOpen) return null;
    const handleClose = ()=>{
        setSuccessRef('');
        setError('');
        setCheckoutOpen(false);
    };
    const handleSubmit = async (e)=>{
        e.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            const res = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$order$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["createOrder"])({
                clientNom: nom.trim(),
                clientPrenom: prenom.trim(),
                clientTelephone: telephone.trim(),
                pavillon: pavillon.trim(),
                chambre: chambre.trim(),
                paymentMethod,
                items: cart.cart
            });
            cart.clearCart();
            setSuccessRef(res.reference);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Erreur lors de la commande.');
        } finally{
            setSubmitting(false);
        }
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden animate-pop-in",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "px-5 py-4 border-b border-slate-100 flex items-center justify-between",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                            className: "font-heading font-bold text-lg text-slate-900",
                            children: "Finaliser la commande"
                        }, void 0, false, {
                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                            lineNumber: 66,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            onClick: handleClose,
                            className: "p-1.5 rounded-full text-slate-500 hover:bg-slate-100",
                            "aria-label": "Fermer",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__["X"], {
                                className: "w-5 h-5"
                            }, void 0, false, {
                                fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                lineNumber: 75,
                                columnNumber: 13
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                            lineNumber: 69,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                    lineNumber: 65,
                    columnNumber: 9
                }, this),
                successRef ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "p-6 text-center space-y-4",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$circle$2d$check$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__CheckCircle2$3e$__["CheckCircle2"], {
                                className: "w-8 h-8"
                            }, void 0, false, {
                                fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                lineNumber: 82,
                                columnNumber: 15
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                            lineNumber: 81,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                                    className: "font-heading font-bold text-lg text-slate-900",
                                    children: "Commande enregistrée !"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                    lineNumber: 85,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "text-sm text-slate-600 mt-1",
                                    children: [
                                        "Référence : ",
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("strong", {
                                            className: "text-primary",
                                            children: successRef
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                            lineNumber: 89,
                                            columnNumber: 29
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                    lineNumber: 88,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "text-xs text-slate-500 mt-2",
                                    children: "Le vendeur a été notifié et vous contactera pour la livraison en chambre."
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                    lineNumber: 91,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                            lineNumber: 84,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            onClick: handleClose,
                            className: "w-full py-2.5 rounded-xl bg-primary text-white text-sm font-semibold",
                            children: "Retour au catalogue"
                        }, void 0, false, {
                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                            lineNumber: 95,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                    lineNumber: 80,
                    columnNumber: 11
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                    onSubmit: handleSubmit,
                    className: "p-5 space-y-4 max-h-[80vh] overflow-y-auto",
                    children: [
                        error && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium",
                            children: error
                        }, void 0, false, {
                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                            lineNumber: 106,
                            columnNumber: 15
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "grid grid-cols-2 gap-3",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            className: "block text-xs font-semibold text-slate-700 mb-1",
                                            children: "Prénom"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                            lineNumber: 113,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                            required: true,
                                            value: prenom,
                                            onChange: (e)=>setPrenom(e.target.value),
                                            className: "w-full px-3 py-2 rounded-xl border border-slate-200 text-sm",
                                            placeholder: "Ex: Moussa"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                            lineNumber: 114,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                    lineNumber: 112,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            className: "block text-xs font-semibold text-slate-700 mb-1",
                                            children: "Nom"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                            lineNumber: 123,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                            required: true,
                                            value: nom,
                                            onChange: (e)=>setNom(e.target.value),
                                            className: "w-full px-3 py-2 rounded-xl border border-slate-200 text-sm",
                                            placeholder: "Ex: Diop"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                            lineNumber: 124,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                    lineNumber: 122,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                            lineNumber: 111,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                    className: "block text-xs font-semibold text-slate-700 mb-1",
                                    children: "Téléphone (WhatsApp)"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                    lineNumber: 135,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                    required: true,
                                    type: "tel",
                                    value: telephone,
                                    onChange: (e)=>setTelephone(e.target.value),
                                    className: "w-full px-3 py-2 rounded-xl border border-slate-200 text-sm",
                                    placeholder: "77 123 45 67"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                    lineNumber: 138,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                            lineNumber: 134,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "grid grid-cols-2 gap-3",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            className: "block text-xs font-semibold text-slate-700 mb-1",
                                            children: "Pavillon / Résidence"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                            lineNumber: 150,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                            required: true,
                                            value: pavillon,
                                            onChange: (e)=>setPavillon(e.target.value),
                                            className: "w-full px-3 py-2 rounded-xl border border-slate-200 text-sm",
                                            placeholder: "Ex: Pavillon A"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                            lineNumber: 153,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                    lineNumber: 149,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                            className: "block text-xs font-semibold text-slate-700 mb-1",
                                            children: "Chambre"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                            lineNumber: 162,
                                            columnNumber: 17
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                            required: true,
                                            value: chambre,
                                            onChange: (e)=>setChambre(e.target.value),
                                            className: "w-full px-3 py-2 rounded-xl border border-slate-200 text-sm",
                                            placeholder: "Ex: 12B"
                                        }, void 0, false, {
                                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                            lineNumber: 163,
                                            columnNumber: 17
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                    lineNumber: 161,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                            lineNumber: 148,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                    className: "block text-xs font-semibold text-slate-700 mb-1.5",
                                    children: "Moyen de paiement"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                    lineNumber: 174,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "grid grid-cols-3 gap-2",
                                    children: [
                                        {
                                            id: 'cash',
                                            label: 'Espèces'
                                        },
                                        {
                                            id: 'wave',
                                            label: 'Wave'
                                        },
                                        {
                                            id: 'om',
                                            label: 'Orange Money'
                                        }
                                    ].map((opt)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                            type: "button",
                                            onClick: ()=>setPaymentMethod(opt.id),
                                            className: `py-2 px-3 rounded-xl border text-xs font-semibold transition-colors ${paymentMethod === opt.id ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`,
                                            children: opt.label
                                        }, opt.id, false, {
                                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                            lineNumber: 183,
                                            columnNumber: 19
                                        }, this))
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                    lineNumber: 177,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                            lineNumber: 173,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "pt-2 border-t border-slate-100 flex items-center justify-between text-sm",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "text-slate-600",
                                    children: "Total à payer"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                    lineNumber: 200,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "font-heading font-extrabold text-base text-slate-900",
                                    children: [
                                        cart.total.toLocaleString('fr-FR'),
                                        " FCFA"
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                    lineNumber: 201,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                            lineNumber: 199,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "submit",
                            disabled: submitting || cart.cart.length === 0,
                            className: "w-full py-3 rounded-xl bg-primary text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-primary-hover disabled:opacity-50",
                            children: [
                                submitting && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$loader$2d$circle$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Loader2$3e$__["Loader2"], {
                                    className: "w-4 h-4 animate-spin"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                    lineNumber: 211,
                                    columnNumber: 30
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    children: "Confirmer la commande"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                                    lineNumber: 212,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                            lineNumber: 206,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/cart/CheckoutModal.tsx",
                    lineNumber: 104,
                    columnNumber: 11
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/cart/CheckoutModal.tsx",
            lineNumber: 64,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/cart/CheckoutModal.tsx",
        lineNumber: 63,
        columnNumber: 5
    }, this);
}
_s(CheckoutModal, "htBrBDJShlc4svK68xwJ3tsg+lY=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useApp"]
    ];
});
_c = CheckoutModal;
var _c;
__turbopack_context__.k.register(_c, "CheckoutModal");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/components/layout/AppShell.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "AppShell",
    ()=>AppShell
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/context/AppContext.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$layout$2f$Header$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/layout/Header.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$layout$2f$BottomNav$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/layout/BottomNav.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cart$2f$CartModal$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/cart/CartModal.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cart$2f$CheckoutModal$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/cart/CheckoutModal.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$auth$2f$BuyerAuthModal$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/components/auth/BuyerAuthModal.tsx [app-client] (ecmascript)");
'use client';
;
;
;
;
;
;
;
function AppShell({ children }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["AppProvider"], {
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "min-h-screen flex flex-col bg-background",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$layout$2f$Header$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Header"], {}, void 0, false, {
                    fileName: "[project]/src/components/layout/AppShell.tsx",
                    lineNumber: 15,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
                    className: "flex-1 pb-safe-content sm:pb-12",
                    children: children
                }, void 0, false, {
                    fileName: "[project]/src/components/layout/AppShell.tsx",
                    lineNumber: 16,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$layout$2f$BottomNav$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["BottomNav"], {}, void 0, false, {
                    fileName: "[project]/src/components/layout/AppShell.tsx",
                    lineNumber: 17,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cart$2f$CartModal$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CartModal"], {}, void 0, false, {
                    fileName: "[project]/src/components/layout/AppShell.tsx",
                    lineNumber: 18,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$cart$2f$CheckoutModal$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CheckoutModal"], {}, void 0, false, {
                    fileName: "[project]/src/components/layout/AppShell.tsx",
                    lineNumber: 19,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$components$2f$auth$2f$BuyerAuthModal$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["BuyerAuthModal"], {}, void 0, false, {
                    fileName: "[project]/src/components/layout/AppShell.tsx",
                    lineNumber: 20,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/layout/AppShell.tsx",
            lineNumber: 14,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/layout/AppShell.tsx",
        lineNumber: 13,
        columnNumber: 5
    }, this);
}
_c = AppShell;
var _c;
__turbopack_context__.k.register(_c, "AppShell");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/components/layout/BottomNav.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "BottomNav",
    ()=>BottomNav
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$house$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Home$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/house.mjs [app-client] (ecmascript) <export default as Home>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$calendar$2d$days$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__CalendarDays$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/calendar-days.mjs [app-client] (ecmascript) <export default as CalendarDays>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$building$2d$complex$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Building2$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/building-complex.mjs [app-client] (ecmascript) <export default as Building2>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$package$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Package$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/package.mjs [app-client] (ecmascript) <export default as Package>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$user$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__User$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/user.mjs [app-client] (ecmascript) <export default as User>");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/context/AppContext.tsx [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
;
function BottomNav() {
    _s();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    const { user, profile, setAuthModalOpen } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useApp"])();
    const accountHref = profile?.role === 'superadmin' ? '/admin' : profile?.role === 'vendeur' ? '/seller' : '/profile';
    const items = [
        {
            href: '/',
            label: 'Accueil',
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$house$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Home$3e$__["Home"],
            active: pathname === '/'
        },
        {
            href: '/housing',
            label: 'Logements',
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$building$2d$complex$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Building2$3e$__["Building2"],
            active: pathname.startsWith('/housing')
        },
        {
            href: '/events',
            label: 'Événements',
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$calendar$2d$days$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__CalendarDays$3e$__["CalendarDays"],
            active: pathname.startsWith('/events')
        },
        {
            href: '/orders',
            label: 'Commandes',
            icon: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$package$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Package$3e$__["Package"],
            active: pathname.startsWith('/orders')
        }
    ];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
        "aria-label": "Navigation principale",
        className: "fixed-gpu-bottom z-40 sm:hidden glass-panel border-t border-slate-200/80 pb-safe",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "grid grid-cols-5 h-14 items-center",
            children: [
                items.map((item)=>{
                    const Icon = item.icon;
                    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                        href: item.href,
                        className: `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${item.active ? 'text-primary font-semibold' : 'text-slate-500 hover:text-slate-800'}`,
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Icon, {
                                className: "w-5 h-5"
                            }, void 0, false, {
                                fileName: "[project]/src/components/layout/BottomNav.tsx",
                                lineNumber: 42,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                children: item.label
                            }, void 0, false, {
                                fileName: "[project]/src/components/layout/BottomNav.tsx",
                                lineNumber: 43,
                                columnNumber: 15
                            }, this)
                        ]
                    }, item.href, true, {
                        fileName: "[project]/src/components/layout/BottomNav.tsx",
                        lineNumber: 35,
                        columnNumber: 13
                    }, this);
                }),
                user ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                    href: accountHref,
                    className: `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${pathname.startsWith('/profile') || pathname.startsWith('/seller') || pathname.startsWith('/admin') ? 'text-primary font-semibold' : 'text-slate-500 hover:text-slate-800'}`,
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$user$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__User$3e$__["User"], {
                            className: "w-5 h-5"
                        }, void 0, false, {
                            fileName: "[project]/src/components/layout/BottomNav.tsx",
                            lineNumber: 59,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            children: "Compte"
                        }, void 0, false, {
                            fileName: "[project]/src/components/layout/BottomNav.tsx",
                            lineNumber: 60,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/layout/BottomNav.tsx",
                    lineNumber: 49,
                    columnNumber: 11
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                    type: "button",
                    onClick: ()=>setAuthModalOpen(true),
                    className: "flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-500 hover:text-slate-800",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$user$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__User$3e$__["User"], {
                            className: "w-5 h-5"
                        }, void 0, false, {
                            fileName: "[project]/src/components/layout/BottomNav.tsx",
                            lineNumber: 68,
                            columnNumber: 13
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            children: "Connexion"
                        }, void 0, false, {
                            fileName: "[project]/src/components/layout/BottomNav.tsx",
                            lineNumber: 69,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/layout/BottomNav.tsx",
                    lineNumber: 63,
                    columnNumber: 11
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/layout/BottomNav.tsx",
            lineNumber: 31,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/layout/BottomNav.tsx",
        lineNumber: 27,
        columnNumber: 5
    }, this);
}
_s(BottomNav, "woRLMqV9ELijylMACK9Ne5e6FB8=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useApp"]
    ];
});
_c = BottomNav;
var _c;
__turbopack_context__.k.register(_c, "BottomNav");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/components/layout/Header.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "Header",
    ()=>Header
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$shopping$2d$bag$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ShoppingBag$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/shopping-bag.mjs [app-client] (ecmascript) <export default as ShoppingBag>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$heart$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Heart$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/heart.mjs [app-client] (ecmascript) <export default as Heart>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$search$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Search$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/search.mjs [app-client] (ecmascript) <export default as Search>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$user$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__User$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/user.mjs [app-client] (ecmascript) <export default as User>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__ = __turbopack_context__.i("[project]/node_modules/lucide-react/dist/esm/icons/x.mjs [app-client] (ecmascript) <export default as X>");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/context/AppContext.tsx [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
;
function Header() {
    _s();
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"])();
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRouter"])();
    const { user, profile, cart, favorites, setCartOpen, setAuthModalOpen, searchQuery, setSearchQuery } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useApp"])();
    const handleSearchChange = (value)=>{
        setSearchQuery(value);
        if (pathname !== '/' && value.trim()) {
            router.push('/');
        }
    };
    const displayName = profile?.shop_name || profile?.full_name || user?.email?.split('@')[0] || 'Compte';
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
        className: "sticky-gpu-top z-40 glass-panel border-b border-slate-200/80 pt-safe",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                    href: "/",
                    className: "flex items-center gap-2.5 shrink-0",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                            src: "/assets/logo.webp",
                            alt: "Campus Market UIDT",
                            className: "w-9 h-9 rounded-xl object-cover shadow-sm"
                        }, void 0, false, {
                            fileName: "[project]/src/components/layout/Header.tsx",
                            lineNumber: 36,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "hidden sm:block leading-tight",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "font-heading font-extrabold text-base text-slate-900 block",
                                    children: "Campus Market"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/layout/Header.tsx",
                                    lineNumber: 42,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "text-[11px] font-medium text-primary",
                                    children: "UIDT Thiès"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/layout/Header.tsx",
                                    lineNumber: 45,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/layout/Header.tsx",
                            lineNumber: 41,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/layout/Header.tsx",
                    lineNumber: 35,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex-1 max-w-md relative",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$search$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Search$3e$__["Search"], {
                            className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        }, void 0, false, {
                            fileName: "[project]/src/components/layout/Header.tsx",
                            lineNumber: 50,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                            type: "search",
                            value: searchQuery,
                            onChange: (e)=>handleSearchChange(e.target.value),
                            placeholder: "Rechercher un plat, vêtement, vendeur...",
                            className: "w-full pl-9 pr-8 py-2 text-sm bg-slate-100/90 hover:bg-slate-100 focus:bg-white border border-transparent focus:border-primary/40 rounded-full transition-colors",
                            "aria-label": "Rechercher sur Campus Market"
                        }, void 0, false, {
                            fileName: "[project]/src/components/layout/Header.tsx",
                            lineNumber: 51,
                            columnNumber: 11
                        }, this),
                        searchQuery && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            onClick: ()=>setSearchQuery(''),
                            className: "absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600",
                            "aria-label": "Effacer la recherche",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$x$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__X$3e$__["X"], {
                                className: "w-4 h-4"
                            }, void 0, false, {
                                fileName: "[project]/src/components/layout/Header.tsx",
                                lineNumber: 66,
                                columnNumber: 15
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/components/layout/Header.tsx",
                            lineNumber: 60,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/layout/Header.tsx",
                    lineNumber: 49,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "flex items-center gap-1.5 sm:gap-2 shrink-0",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                            href: "/?favorites=1",
                            className: "relative p-2 rounded-full text-slate-600 hover:bg-slate-100 transition-colors",
                            "aria-label": "Favoris",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$heart$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Heart$3e$__["Heart"], {
                                    className: "w-5 h-5"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/layout/Header.tsx",
                                    lineNumber: 77,
                                    columnNumber: 13
                                }, this),
                                favorites.count > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center",
                                    children: favorites.count
                                }, void 0, false, {
                                    fileName: "[project]/src/components/layout/Header.tsx",
                                    lineNumber: 79,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/layout/Header.tsx",
                            lineNumber: 72,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            onClick: ()=>setCartOpen(true),
                            className: "relative p-2 rounded-full text-slate-700 hover:bg-slate-100 transition-colors",
                            "aria-label": "Ouvrir le panier",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$shopping$2d$bag$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__ShoppingBag$3e$__["ShoppingBag"], {
                                    className: "w-5 h-5"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/layout/Header.tsx",
                                    lineNumber: 91,
                                    columnNumber: 13
                                }, this),
                                cart.count > 0 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center",
                                    children: cart.count
                                }, void 0, false, {
                                    fileName: "[project]/src/components/layout/Header.tsx",
                                    lineNumber: 93,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/layout/Header.tsx",
                            lineNumber: 85,
                            columnNumber: 11
                        }, this),
                        user ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                            href: profile?.role === 'superadmin' ? '/admin' : profile?.role === 'vendeur' ? '/seller' : '/profile',
                            className: "hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-light text-primary text-xs font-semibold hover:bg-blue-100 transition-colors",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$user$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__User$3e$__["User"], {
                                    className: "w-3.5 h-3.5"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/layout/Header.tsx",
                                    lineNumber: 110,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    className: "max-w-[110px] truncate",
                                    children: displayName
                                }, void 0, false, {
                                    fileName: "[project]/src/components/layout/Header.tsx",
                                    lineNumber: 111,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/layout/Header.tsx",
                            lineNumber: 100,
                            columnNumber: 13
                        }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                            type: "button",
                            onClick: ()=>setAuthModalOpen(true),
                            className: "hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$user$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__User$3e$__["User"], {
                                    className: "w-3.5 h-3.5"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/layout/Header.tsx",
                                    lineNumber: 119,
                                    columnNumber: 15
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                    children: "Connexion"
                                }, void 0, false, {
                                    fileName: "[project]/src/components/layout/Header.tsx",
                                    lineNumber: 120,
                                    columnNumber: 15
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/src/components/layout/Header.tsx",
                            lineNumber: 114,
                            columnNumber: 13
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/src/components/layout/Header.tsx",
                    lineNumber: 71,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/layout/Header.tsx",
            lineNumber: 34,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/layout/Header.tsx",
        lineNumber: 33,
        columnNumber: 5
    }, this);
}
_s(Header, "QiURy/gmjBMIx+JdDwlkB23ULs4=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["usePathname"],
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRouter"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$context$2f$AppContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useApp"]
    ];
});
_c = Header;
var _c;
__turbopack_context__.k.register(_c, "Header");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/config/announcements.js [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "ANNONCE_CONFIG",
    ()=>ANNONCE_CONFIG,
    "CAROUSEL_TYPES",
    ()=>CAROUSEL_TYPES,
    "DEFAULT_CAROUSEL_SLIDES",
    ()=>DEFAULT_CAROUSEL_SLIDES,
    "STUDENT_AD_CONFIG",
    ()=>STUDENT_AD_CONFIG
]);
/**
 * Configuration & Données par défaut du Carrousel d'Accueil (16:9)
 * Panneau d'Annonces Campus, Publicités / Bons Plans & Mises en avant Partenaires.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$support$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/config/support.js [app-client] (ecmascript)");
;
const ANNONCE_CONFIG = {
    price: 250,
    currency: 'XOF',
    priceDisplay: '250 FCFA',
    durationDays: 7,
    maxPendingPerSeller: 3,
    maxTitleLength: 60,
    maxTextLength: 300,
    paymentLink: 'https://link.saspay.me/1aio4avhabm'
};
const STUDENT_AD_CONFIG = {
    price: 250,
    currency: 'XOF',
    priceDisplay: '250 FCFA',
    durationDays: 5,
    paymentLink: 'https://link.saspay.me/1aio4avhabm',
    aspectRatio: '16:9'
};
const CAROUSEL_TYPES = {
    annonce: {
        id: 'annonce',
        label: 'Annonce Campus',
        icon: 'fa-bullhorn',
        badgeColor: 'bg-blue-500/90 text-white',
        defaultBadge: '📢 Info Campus',
        gradient: 'from-blue-700 via-indigo-700 to-slate-900'
    },
    pub: {
        id: 'pub',
        label: 'Publicité & Promo',
        icon: 'fa-fire',
        badgeColor: 'bg-amber-500/95 text-slate-950 font-black',
        defaultBadge: '🔥 Promo Flash',
        gradient: 'from-amber-600 via-rose-700 to-indigo-950'
    },
    partenaire: {
        id: 'partenaire',
        label: 'Mise en avant Partenaire',
        icon: 'fa-handshake',
        badgeColor: 'bg-emerald-500/90 text-white',
        defaultBadge: '🤝 Partenaire Officiel',
        gradient: 'from-emerald-700 via-teal-800 to-slate-950'
    }
};
const DEFAULT_CAROUSEL_SLIDES = [
    {
        id: 'slide-default-1',
        title: 'Vos repas & fournitures à votre porte',
        subtitle: 'Commandez directement auprès des étudiants-marchands de l’UIDT. Livraison pavillon-à-pavillon.',
        slide_type: 'annonce',
        badge: '📢 Info Campus',
        image_url: '/assets/banners/banner-welcome.svg',
        link_url: '#catalog',
        link_text: 'Explorer les offres',
        display_order: 1,
        is_active: true
    },
    {
        id: 'slide-default-2',
        title: 'Bons plans & Réductions spéciales examens',
        subtitle: 'Menus chauds, polycopiés et clés USB à prix étudiants négociés avec les commerçants du campus.',
        slide_type: 'pub',
        badge: '🔥 Bons Plans',
        image_url: '/assets/banners/banner-bons-plans.svg',
        link_url: '#category/restauration',
        link_text: 'Profiter des promos',
        display_order: 2,
        is_active: true
    },
    {
        id: 'slide-default-3',
        title: 'Amicales, Commerces & Sponsors : Devenez Partenaire',
        subtitle: 'Valorisez vos activités, événements ou services auprès de toute la communauté estudiantine de Thiès.',
        slide_type: 'annonce',
        badge: '🤝 Partenariat',
        image_url: '/assets/banners/banner-partenaires.svg',
        link_url: `https://wa.me/${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$support$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUPPORT_CONFIG"].phoneRaw}?text=${encodeURIComponent("Bonjour Campus Market ! Je souhaite devenir partenaire officiel de la plateforme.")}`,
        link_text: 'Devenir Partenaire',
        display_order: 3,
        is_active: true
    }
];
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/config/partners.js [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "DEFAULT_PARTNERS",
    ()=>DEFAULT_PARTNERS,
    "PARTNER_CATEGORIES",
    ()=>PARTNER_CATEGORIES,
    "getBecomePartnerWhatsappUrl",
    ()=>getBecomePartnerWhatsappUrl,
    "getPartnerContactWhatsappUrl",
    ()=>getPartnerContactWhatsappUrl
]);
/**
 * Configuration & Catégories des Partenaires Campus Market (UIDT)
 * La liste est initialisée vide pour permettre à l'administrateur d'ajouter
 * lui-même les partenaires réels via l'espace SuperAdmin.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$support$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/config/support.js [app-client] (ecmascript)");
;
const PARTNER_CATEGORIES = {
    all: {
        id: 'all',
        label: 'Tous les partenaires',
        icon: 'fa-layer-group'
    },
    amicale: {
        id: 'amicale',
        label: 'Amicales & Associations',
        icon: 'fa-graduation-cap',
        badgeClass: 'bg-blue-50 text-blue-700 border-blue-200'
    },
    payment: {
        id: 'payment',
        label: 'Paiements Sécurisés',
        icon: 'fa-shield-halved',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200'
    },
    local_business: {
        id: 'local_business',
        label: 'Commerces & Restauration',
        icon: 'fa-utensils',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200'
    },
    sponsor: {
        id: 'sponsor',
        label: 'Sponsors & Alliances',
        icon: 'fa-award',
        badgeClass: 'bg-purple-50 text-purple-700 border-purple-200'
    },
    autre: {
        id: 'autre',
        label: 'Autres Services',
        icon: 'fa-handshake',
        badgeClass: 'bg-slate-50 text-slate-700 border-slate-200'
    }
};
const DEFAULT_PARTNERS = [];
function getBecomePartnerWhatsappUrl() {
    const text = "Bonjour l'équipe Campus Market UIDT ! Je représente une amicale / un commerce / un service et je souhaite devenir partenaire officiel de la plateforme.";
    return `https://wa.me/${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$support$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUPPORT_CONFIG"].phoneRaw}?text=${encodeURIComponent(text)}`;
}
function getPartnerContactWhatsappUrl(partner) {
    const partnerName = partner?.name?.trim() || 'Partenaire';
    const perkText = partner?.perk?.trim() ? ` concernant l'avantage étudiant "${partner.perk.trim()}"` : '';
    const message = `Bonjour ${partnerName}, je vous contacte depuis la plateforme Campus Market (Université Iba Der Thiam de Thiès - UIDT)${perkText} au sujet de vos services et offres partenaires.`;
    // 1. Détection d'un numéro de téléphone dédié
    let rawPhone = partner?.whatsapp_phone || partner?.phone || '';
    if (typeof rawPhone === 'string') {
        rawPhone = rawPhone.replace(/[^0-9]/g, '');
        if (rawPhone.startsWith('00221')) rawPhone = rawPhone.slice(2);
        if (rawPhone.length === 9 && [
            '77',
            '78',
            '76',
            '70',
            '75'
        ].some((p)=>rawPhone.startsWith(p))) {
            rawPhone = `221${rawPhone}`;
        }
    }
    if (rawPhone && rawPhone.length >= 9) {
        return `https://wa.me/${rawPhone}?text=${encodeURIComponent(message)}`;
    }
    // 2. Si le lien website_url est déjà un lien wa.me
    if (partner?.website_url && partner.website_url.includes('wa.me')) {
        const cleanUrl = partner.website_url.split('?')[0];
        return `${cleanUrl}?text=${encodeURIComponent(message)}`;
    }
    // 3. Repli intelligent sur le guichet officiel de la plateforme Campus Market avec mention du partenaire
    const fallbackMsg = `Bonjour l'équipe Campus Market UIDT, je vous contacte depuis la plateforme au sujet du partenaire officiel "${partnerName}". Pouvez-vous me mettre en relation ?`;
    return `https://wa.me/${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$support$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUPPORT_CONFIG"].phoneRaw}?text=${encodeURIComponent(fallbackMsg)}`;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/config/subscription.js [app-client] (ecmascript)",((__turbopack_context__) => {


/**
 * Configuration centralisée des formules d'abonnement et de la passerelle SasPay.
 * Campus Market - Université Iba Der Thiam de Thiès (UIDT).
 */ __turbopack_context__.s([
    "COMPTEURS_DEPUIS_BASCULE",
    ()=>COMPTEURS_DEPUIS_BASCULE,
    "FEATURE_FLAGS",
    ()=>FEATURE_FLAGS,
    "FREE_TRIAL_CONFIG",
    ()=>FREE_TRIAL_CONFIG,
    "PAYMENT_OPERATORS",
    ()=>PAYMENT_OPERATORS,
    "PLAN_ALIASES",
    ()=>PLAN_ALIASES,
    "SASPAY_PAYMENT_LINKS",
    ()=>SASPAY_PAYMENT_LINKS,
    "SUBSCRIPTION_PLANS",
    ()=>SUBSCRIPTION_PLANS,
    "computePromotionQuota",
    ()=>computePromotionQuota,
    "computeSubscriptionStatus",
    ()=>computeSubscriptionStatus,
    "getDakarMonthStart",
    ()=>getDakarMonthStart,
    "getDakarWeekStart",
    ()=>getDakarWeekStart,
    "getMaxProductsForPlan",
    ()=>getMaxProductsForPlan,
    "getPlanDetails",
    ()=>getPlanDetails,
    "resolvePlanKey",
    ()=>resolvePlanKey
]);
const FEATURE_FLAGS = {
    QUOTAS_ENABLED: false,
    ANNONCES_ENABLED: false,
    ADMIN_STATS_V2: false
};
const COMPTEURS_DEPUIS_BASCULE = true; // Démarrage des compteurs Découverte à la date de bascule
const FREE_TRIAL_CONFIG = {
    durationDays: 0,
    maxProducts: 1,
    planId: 'decouverte',
    label: 'Pack Découverte (0 FCFA)'
};
const SASPAY_PAYMENT_LINKS = {
    starter: 'https://link.saspay.me/hgc4jifsarq',
    pro: 'https://link.saspay.me/gxky6adwejc'
};
const PLAN_ALIASES = {
    starter: 'starter',
    pro: 'starter',
    business: 'pro',
    pack_pro: 'starter',
    pack_business: 'pro',
    pack_starter: 'starter',
    decouverte: 'decouverte',
    free: 'decouverte'
};
function resolvePlanKey(planId, amount) {
    if (amount !== undefined && amount !== null && !isNaN(Number(amount))) {
        const numAmount = Number(amount);
        if (numAmount >= 2000) return 'pro'; // Pack Business (2 000 FCFA, compatible ancien 2 500)
        if (numAmount >= 1000) return 'starter'; // Pack Pro (1 000 FCFA, compatible ancien 1 500)
        if (numAmount === 0) return 'decouverte';
    }
    if (!planId) return 'starter';
    const clean = String(planId).trim().toLowerCase();
    if (clean === 'business' || clean === 'pack_business') {
        return 'pro';
    }
    if (clean === 'starter' || clean === 'pack_starter') {
        return 'starter';
    }
    if (clean === 'decouverte' || clean === 'free') {
        return 'decouverte';
    }
    if (clean === 'pro' || clean === 'pack_pro') {
        return 'starter'; // Commercial Pack Pro -> clé technique starter
    }
    return PLAN_ALIASES[clean] || 'starter';
}
const SUBSCRIPTION_PLANS = {
    decouverte: {
        id: 'decouverte',
        name: 'Pack Découverte',
        prix: 0,
        price: 0,
        currency: 'XOF',
        priceDisplay: 'Gratuit (0 FCFA)',
        period: 'mois',
        durationDays: 30,
        isPermanent: true,
        isFree: true,
        max_produits: 1,
        maxProducts: 1,
        max_ventes_mois: 5,
        maxValidatedSalesPerMonth: 5,
        maxOrdersPerMonth: 15,
        promos_par_periode: 0,
        periode_promo: 'none',
        allowPromotions: false,
        freeAdsPerMonth: 0,
        top_vendeurs: false,
        allowTopShops: false,
        paymentLink: null,
        badge: 'Découverte',
        badgeColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        description: 'Formule permanente gratuite pour tester et vendre à l\'UIDT',
        features: [
            '1 article actif en vente',
            'Jusqu\'à 5 ventes validées par mois',
            'Notifications & encaissement direct Wave/OM'
        ]
    },
    starter: {
        id: 'starter',
        name: 'Pack Pro',
        prix: 1000,
        price: 1000,
        currency: 'XOF',
        priceDisplay: '1 000 FCFA',
        period: 'mois',
        durationDays: 30,
        max_produits: 5,
        maxProducts: 5,
        max_ventes_mois: null,
        maxValidatedSalesPerMonth: null,
        maxOrdersPerMonth: null,
        promos_par_periode: 1,
        periode_promo: 'month',
        allowPromotions: true,
        maxPromotionsPerMonth: 1,
        freeAdsPerMonth: 0,
        top_vendeurs: false,
        allowTopShops: false,
        paymentLink: SASPAY_PAYMENT_LINKS.starter,
        badge: 'Pro',
        badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        description: 'Pour développer vos ventes régulières avec promotions mensuelles',
        features: [
            'Catalogue jusqu\'à 5 articles actifs',
            'Commandes & ventes validées illimitées',
            '1 promotion d\'article par mois (7 jours en tête de liste)',
            'Notifications & encaissement direct Wave/OM'
        ]
    },
    pro: {
        id: 'pro',
        name: 'Pack Business',
        prix: 2000,
        price: 2000,
        currency: 'XOF',
        priceDisplay: '2 000 FCFA',
        period: 'mois',
        durationDays: 30,
        max_produits: 10,
        maxProducts: 10,
        max_ventes_mois: null,
        maxValidatedSalesPerMonth: null,
        maxOrdersPerMonth: null,
        promos_par_periode: 1,
        periode_promo: 'week',
        maxPromotionsPerWeek: 1,
        promotionsFrequency: 'week',
        allowPromotions: true,
        freeAdsPerMonth: 0,
        top_vendeurs: true,
        allowTopShops: true,
        paymentLink: SASPAY_PAYMENT_LINKS.pro,
        badge: 'Business',
        badgeColor: 'bg-amber-400 text-slate-950 border-amber-500',
        description: 'Pour les commerçants majeurs et les boutiques à fort volume',
        features: [
            'Catalogue jusqu\'à 10 articles actifs',
            'Commandes & ventes validées illimitées',
            '1 promotion par semaine (reset chaque lundi)',
            'Mise en avant exclusive dans « Top vendeurs » (FR-18)'
        ]
    }
};
// Alias commercial direct pour SUBSCRIPTION_PLANS.business
SUBSCRIPTION_PLANS.business = SUBSCRIPTION_PLANS.pro;
const PAYMENT_OPERATORS = [
    {
        id: 'wave',
        name: 'Wave',
        label: 'Wave Sénégal',
        tagline: 'Paiement instantané sans frais',
        icon: 'fa-solid fa-water',
        primaryColor: '#1dc4fe',
        borderColor: 'border-sky-400',
        activeClass: 'border-sky-500 bg-sky-50/60 ring-2 ring-sky-300 shadow-sm',
        badgeClass: 'bg-sky-500 text-white',
        instructions: 'Scannez le QR Code ou validez la notification push Wave sur votre mobile.'
    },
    {
        id: 'om',
        name: 'Orange Money',
        label: 'Orange Money',
        tagline: 'Direct depuis votre compte OM',
        icon: 'fa-solid fa-mobile-screen-button',
        primaryColor: '#ff7900',
        borderColor: 'border-orange-400',
        activeClass: 'border-orange-500 bg-orange-50/60 ring-2 ring-orange-300 shadow-sm',
        badgeClass: 'bg-orange-500 text-white',
        instructions: 'Confirmez le débit sur votre téléphone Orange Money.'
    }
];
function getPlanDetails(planId) {
    if (planId && SUBSCRIPTION_PLANS[planId]) {
        return SUBSCRIPTION_PLANS[planId];
    }
    const resolvedKey = resolvePlanKey(planId);
    if (resolvedKey && SUBSCRIPTION_PLANS[resolvedKey]) {
        return SUBSCRIPTION_PLANS[resolvedKey];
    }
    return SUBSCRIPTION_PLANS.starter;
}
function getMaxProductsForPlan(planId) {
    const plan = getPlanDetails(planId);
    return plan.maxProducts || 5;
}
function computeSubscriptionStatus(profile) {
    if (!profile) {
        return {
            status: 'trial_expired',
            daysLeft: 0,
            daysRemaining: 0,
            isExpired: true,
            isPaid: false,
            isTrial: false,
            isSuperAdmin: false,
            canPublish: false,
            canSell: false,
            maxProducts: 0,
            plan: SUBSCRIPTION_PLANS.starter,
            expiresAt: null
        };
    }
    if (profile.role === 'superadmin') {
        return {
            status: 'superadmin',
            daysLeft: 999,
            daysRemaining: 999,
            isExpired: false,
            isPaid: true,
            isTrial: false,
            isSuperAdmin: true,
            canPublish: true,
            canSell: true,
            maxProducts: 10,
            plan: SUBSCRIPTION_PLANS.pro,
            expiresAt: null
        };
    }
    const now = Date.now();
    const plan = getPlanDetails(profile.subscription_plan);
    // 1. Vérification de l'abonnement payant
    if (profile.subscription_expires_at) {
        const paidExpiry = new Date(profile.subscription_expires_at).getTime();
        if (paidExpiry > now) {
            const daysLeft = Math.max(0, Math.ceil((paidExpiry - now) / (1000 * 60 * 60 * 24)));
            return {
                status: 'active',
                daysLeft,
                daysRemaining: daysLeft,
                isExpired: false,
                isPaid: true,
                isTrial: false,
                isSuperAdmin: false,
                canPublish: true,
                canSell: true,
                maxProducts: plan.maxProducts || 5,
                maxOrdersPerMonth: plan.maxOrdersPerMonth,
                maxValidatedSalesPerMonth: plan.maxValidatedSalesPerMonth,
                plan,
                expiresAt: new Date(paidExpiry)
            };
        } else {
            // Abonnement payant arrivé à terme
            // Rétrogradation automatique vers le pack Découverte permanent (0 FCFA)
            const decouvertePlan = SUBSCRIPTION_PLANS.decouverte;
            return {
                status: 'decouverte',
                daysLeft: 999,
                daysRemaining: 999,
                isExpired: false,
                isPaid: false,
                isTrial: false,
                isSuperAdmin: false,
                canPublish: true,
                canSell: true,
                maxProducts: 1,
                maxOrdersPerMonth: 15,
                ordersLimitPerMonth: 15,
                maxValidatedSalesPerMonth: 5,
                salesLimitPerMonth: 5,
                plan: decouvertePlan,
                expiresAt: null
            };
        }
    }
    // 2. Absence d'abonnement payant actif : Attribution permanente du Pack Découverte (0 FCFA)
    const decouvertePlan = SUBSCRIPTION_PLANS.decouverte;
    return {
        status: 'decouverte',
        daysLeft: 999,
        daysRemaining: 999,
        isExpired: false,
        isPaid: false,
        isTrial: false,
        isSuperAdmin: false,
        canPublish: true,
        canSell: true,
        maxProducts: 1,
        maxOrdersPerMonth: 15,
        ordersLimitPerMonth: 15,
        maxValidatedSalesPerMonth: 5,
        salesLimitPerMonth: 5,
        plan: decouvertePlan,
        expiresAt: null
    };
}
function getDakarWeekStart(date = new Date()) {
    const d = new Date(date);
    const day = d.getUTCDay(); // 0 = dimanche, 1 = lundi...
    const diff = (day === 0 ? -6 : 1) - day;
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + diff, 0, 0, 0, 0));
}
function getDakarMonthStart(date = new Date()) {
    const d = new Date(date);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 0, 0, 0, 0));
}
function computePromotionQuota(profile) {
    if (!profile) {
        return {
            allowed: false,
            used: 0,
            remaining: 0,
            max: 0,
            period: 'none',
            counterText: 'Mise en avant 7 jours réservée aux formules Pro (1/mois) et Business (1/semaine)',
            limitReachedMessage: ''
        };
    }
    const subStatus = computeSubscriptionStatus(profile);
    // Les administrateurs marchands disposent de promotions illimitées sans blocage de quota
    if (profile.role === 'superadmin' || subStatus?.isSuperAdmin) {
        return {
            allowed: true,
            isBusiness: true,
            isSuperAdmin: true,
            planKey: 'superadmin',
            planName: 'Admin Marchand',
            used: 0,
            max: 999,
            remaining: 999,
            period: 'none',
            counterText: 'Mise en avant illimitée (Compte Admin ♾️)',
            limitReachedMessage: ''
        };
    }
    const planObj = subStatus?.plan || getPlanDetails(profile.subscription_plan || profile.pack_actuel);
    const planKey = planObj?.id || 'decouverte';
    const isPaidActive = subStatus.isPaid || subStatus.isSuperAdmin;
    if (!isPaidActive || !planObj.allowPromotions) {
        return {
            allowed: false,
            planKey,
            planName: planObj.name,
            used: 0,
            remaining: 0,
            max: 0,
            period: 'none',
            counterText: 'Mise en avant 7 jours réservée aux formules Pro (1/mois) et Business (1/semaine)',
            limitReachedMessage: ''
        };
    }
    const isBusiness = planKey === 'pro'; // 'pro' est la clé technique du Pack Business
    const now = new Date();
    const periodStart = isBusiness ? getDakarWeekStart(now) : getDakarMonthStart(now);
    const userPeriodStart = profile.promotions_period_start ? new Date(profile.promotions_period_start) : null;
    let used = Number(profile.promotions_used_this_period) || 0;
    if (!userPeriodStart || userPeriodStart < periodStart) {
        used = 0;
    }
    const max = planObj.promos_par_periode || 1;
    const remaining = Math.max(0, max - used);
    const period = isBusiness ? 'week' : 'month';
    const limitReachedMessage = isBusiness ? 'Vous avez utilisé votre promotion de la semaine. Prochaine disponible lundi.' : 'Vous avez utilisé votre promotion du mois. Prochaine disponible le 1er du mois.';
    const counterText = remaining > 0 ? `Promotions restantes : ${remaining}/${max} ${isBusiness ? 'cette semaine' : 'ce mois-ci'}` : limitReachedMessage;
    return {
        allowed: true,
        isBusiness,
        planKey,
        planName: planObj.name,
        used,
        max,
        remaining,
        period,
        counterText,
        limitReachedMessage
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/config/support.js [app-client] (ecmascript)",((__turbopack_context__) => {


/**
 * Configuration officielle du Support & Assistance Campus Market (UIDT)
 */ __turbopack_context__.s([
    "SUPPORT_CONFIG",
    ()=>SUPPORT_CONFIG,
    "default",
    ()=>__TURBOPACK__default__export__
]);
const SUPPORT_CONFIG = {
    phone: '+221 77 606 45 96',
    phoneDisplay: '+221 77 606 45 96',
    phoneRaw: '221776064596',
    email: 'assistance@campusmarket-uidt.com',
    phoneCallUrl: 'tel:+221776064596',
    whatsappUrl: 'https://wa.me/221776064596?text=' + encodeURIComponent("Bonjour ! Je contacte l'assistance et le support Campus Market UIDT."),
    whatsappResetUrl: 'https://wa.me/221776064596?text=' + encodeURIComponent("Bonjour ! J'ai oublié mon mot de passe pour mon compte vendeur Campus Market UIDT.\nMon adresse email est : "),
    ambassadorsWhatsappGroupUrl: 'https://chat.whatsapp.com/CF1hXbEptVcAa4ly00JN1X?s=cl&p=i&iam=2',
    mailResetUrl: 'mailto:assistance@campusmarket-uidt.com?subject=' + encodeURIComponent("Demande de réinitialisation de mot de passe vendeur - UIDT") + '&body=' + encodeURIComponent("Bonjour l'équipe support Campus Market,\n\nJe souhaite réinitialiser le mot de passe de mon compte vendeur.\n\nNom et Prénom :\nNom de ma boutique :\nAdresse email institutionnelle (@univ-thies.sn) :\nNuméro de téléphone :\n\nMerci d'avance pour votre aide.")
};
const __TURBOPACK__default__export__ = SUPPORT_CONFIG;
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/context/AppContext.tsx [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "AppProvider",
    ()=>AppProvider,
    "useApp",
    ()=>useApp
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$hooks$2f$useCart$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/hooks/useCart.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$hooks$2f$useFavorites$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/hooks/useFavorites.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$hooks$2f$useAuthSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/hooks/useAuthSession.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature();
'use client';
;
;
;
;
const AppContext = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createContext"])(null);
function AppProvider({ children }) {
    _s();
    const { user, profile, loading, refreshProfile, signOut } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$hooks$2f$useAuthSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAuthSession"])();
    const cart = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$hooks$2f$useCart$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCart"])();
    const favorites = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$hooks$2f$useFavorites$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useFavorites"])();
    const [isCartOpen, setCartOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [isCheckoutOpen, setCheckoutOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [isAuthModalOpen, setAuthModalOpen] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [selectedProduct, setSelectedProduct] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [searchQuery, setSearchQuery] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])('');
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(AppContext.Provider, {
        value: {
            user,
            profile,
            authLoading: loading,
            refreshProfile,
            signOut,
            cart,
            favorites,
            isCartOpen,
            setCartOpen,
            isCheckoutOpen,
            setCheckoutOpen,
            isAuthModalOpen,
            setAuthModalOpen,
            selectedProduct,
            setSelectedProduct,
            searchQuery,
            setSearchQuery
        },
        children: children
    }, void 0, false, {
        fileName: "[project]/src/context/AppContext.tsx",
        lineNumber: 68,
        columnNumber: 5
    }, this);
}
_s(AppProvider, "ol2mGj48Zt2Qdz8IaU+7JdEg9Yg=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$hooks$2f$useAuthSession$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useAuthSession"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$hooks$2f$useCart$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCart"],
        __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$hooks$2f$useFavorites$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useFavorites"]
    ];
});
_c = AppProvider;
function useApp() {
    _s1();
    const ctx = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useContext"])(AppContext);
    if (!ctx) {
        throw new Error('useApp doit être utilisé à l’intérieur de AppProvider');
    }
    return ctx;
}
_s1(useApp, "/dMy7t63NXD4eYACoT93CePwGrg=");
var _c;
__turbopack_context__.k.register(_c, "AppProvider");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/hooks/useAuthSession.ts [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "useAuthSession",
    ()=>useAuthSession
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/supabase.js [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
'use client';
;
;
function useAuthSession() {
    _s();
    const [user, setUser] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [profile, setProfile] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [loading, setLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(true);
    const refreshProfile = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useCallback"])({
        "useAuthSession.useCallback[refreshProfile]": async (uid)=>{
            if (!uid) {
                setProfile(null);
                return null;
            }
            const { data } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('*').eq('id', uid).maybeSingle();
            setProfile(data || null);
            return data;
        }
    }["useAuthSession.useCallback[refreshProfile]"], []);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useAuthSession.useEffect": ()=>{
            let active = true;
            __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getSession().then({
                "useAuthSession.useEffect": async ({ data })=>{
                    if (!active) return;
                    const sessionUser = data?.session?.user ?? null;
                    setUser(sessionUser);
                    if (sessionUser?.id) {
                        await refreshProfile(sessionUser.id);
                    }
                    if (active) setLoading(false);
                }
            }["useAuthSession.useEffect"]);
            const { data: sub } = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.onAuthStateChange({
                "useAuthSession.useEffect": async (_event, session)=>{
                    if (!active) return;
                    const sessionUser = session?.user ?? null;
                    setUser(sessionUser);
                    if (sessionUser?.id) {
                        await refreshProfile(sessionUser.id);
                    } else {
                        setProfile(null);
                    }
                    setLoading(false);
                }
            }["useAuthSession.useEffect"]);
            return ({
                "useAuthSession.useEffect": ()=>{
                    active = false;
                    sub?.subscription?.unsubscribe();
                }
            })["useAuthSession.useEffect"];
        }
    }["useAuthSession.useEffect"], [
        refreshProfile
    ]);
    return {
        user,
        profile,
        loading,
        refreshProfile: ()=>refreshProfile(user?.id),
        signOut: ()=>__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signOut()
    };
}
_s(useAuthSession, "AJY4F+DHxp+h3Q13EyDJE0OEYqg=");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/hooks/useCart.ts [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "useCart",
    ()=>useCart
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$cart$2d$store$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/cart-store.js [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
'use client';
;
;
function useCart() {
    _s();
    const [state, setState] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])({
        cart: [],
        total: 0,
        count: 0
    });
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useCart.useEffect": ()=>{
            const unsubscribe = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$cart$2d$store$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cartStore"].subscribe({
                "useCart.useEffect.unsubscribe": (nextState)=>{
                    setState({
                        cart: [
                            ...nextState.cart || []
                        ],
                        total: nextState.total || 0,
                        count: nextState.count || 0
                    });
                }
            }["useCart.useEffect.unsubscribe"]);
            return ({
                "useCart.useEffect": ()=>{
                    if (typeof unsubscribe === 'function') unsubscribe();
                }
            })["useCart.useEffect"];
        }
    }["useCart.useEffect"], []);
    return {
        cart: state.cart,
        total: state.total,
        count: state.count,
        addItem: (product, qty = 1)=>__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$cart$2d$store$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cartStore"].addToCart(product, qty),
        updateQuantity: (productId, qty)=>__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$cart$2d$store$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cartStore"].updateQuantity(productId, qty),
        removeItem: (productId)=>__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$cart$2d$store$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cartStore"].removeFromCart(productId),
        clearCart: ()=>__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$cart$2d$store$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cartStore"].clearCart()
    };
}
_s(useCart, "4+AxP0eqt0bn7cEzy5Bk4ksq3F8=");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/hooks/useFavorites.ts [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "useFavorites",
    ()=>useFavorites
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$favorites$2d$store$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/favorites-store.js [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
'use client';
;
;
function useFavorites() {
    _s();
    const [state, setState] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])({
        ids: [],
        count: 0
    });
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useFavorites.useEffect": ()=>{
            const unsubscribe = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$favorites$2d$store$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["favoritesStore"].subscribe({
                "useFavorites.useEffect.unsubscribe": (nextState)=>{
                    setState({
                        ids: [
                            ...nextState.ids || []
                        ],
                        count: nextState.count || 0
                    });
                }
            }["useFavorites.useEffect.unsubscribe"]);
            return ({
                "useFavorites.useEffect": ()=>{
                    if (typeof unsubscribe === 'function') unsubscribe();
                }
            })["useFavorites.useEffect"];
        }
    }["useFavorites.useEffect"], []);
    return {
        ids: state.ids,
        count: state.count,
        isFavorite: (id)=>state.ids.includes(String(id)),
        toggleFavorite: (id)=>__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$favorites$2d$store$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["favoritesStore"].toggleFavorite(id)
    };
}
_s(useFavorites, "S3CZl2nmi6Z7dDASRDZagP/616Y=");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/services/admin-service.js [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "DEFAULT_DELIVERY_LOCATIONS",
    ()=>DEFAULT_DELIVERY_LOCATIONS,
    "SUSPENDED_SELLERS_KEY",
    ()=>SUSPENDED_SELLERS_KEY,
    "addCarouselSlide",
    ()=>addCarouselSlide,
    "addDeliveryLocation",
    ()=>addDeliveryLocation,
    "addPartner",
    ()=>addPartner,
    "adminCreateAccount",
    ()=>adminCreateAccount,
    "adminResetSellerPassword",
    ()=>adminResetSellerPassword,
    "approveSeller",
    ()=>approveSeller,
    "approveSubscriptionPayment",
    ()=>approveSubscriptionPayment,
    "broadcastPushNotification",
    ()=>broadcastPushNotification,
    "buildAllSellersStatsMap",
    ()=>buildAllSellersStatsMap,
    "computeSellerOrderStats",
    ()=>computeSellerOrderStats,
    "default",
    ()=>__TURBOPACK__default__export__,
    "deleteCarouselSlide",
    ()=>deleteCarouselSlide,
    "deleteDeliveryLocation",
    ()=>deleteDeliveryLocation,
    "deletePartner",
    ()=>deletePartner,
    "deleteProductAdmin",
    ()=>deleteProductAdmin,
    "deleteSellerAccount",
    ()=>deleteSellerAccount,
    "ensureAdminSellerProfile",
    ()=>ensureAdminSellerProfile,
    "fetchActiveSellers",
    ()=>fetchActiveSellers,
    "fetchAdminDailyVisits",
    ()=>fetchAdminDailyVisits,
    "fetchAdminGlobalStatsV2",
    ()=>fetchAdminGlobalStatsV2,
    "fetchAllOrdersAdmin",
    ()=>fetchAllOrdersAdmin,
    "fetchAllProductsAdmin",
    ()=>fetchAllProductsAdmin,
    "fetchAllProfilesAdmin",
    ()=>fetchAllProfilesAdmin,
    "fetchCarouselSlides",
    ()=>fetchCarouselSlides,
    "fetchDeliveryLocations",
    ()=>fetchDeliveryLocations,
    "fetchGlobalMetrics",
    ()=>fetchGlobalMetrics,
    "fetchPartners",
    ()=>fetchPartners,
    "fetchPendingSellers",
    ()=>fetchPendingSellers,
    "fetchPendingSubscriptionPayments",
    ()=>fetchPendingSubscriptionPayments,
    "fetchPushBroadcasts",
    ()=>fetchPushBroadcasts,
    "fetchPushSubscribersCount",
    ()=>fetchPushSubscribersCount,
    "fetchSuperAdminLeaderboard",
    ()=>fetchSuperAdminLeaderboard,
    "getSuspendedSellersCache",
    ()=>getSuspendedSellersCache,
    "grantSellerTrialExtension",
    ()=>grantSellerTrialExtension,
    "isSellerSuspended",
    ()=>isSellerSuspended,
    "loginAdmin",
    ()=>loginAdmin,
    "manuallyActivateSubscription",
    ()=>manuallyActivateSubscription,
    "recordPushBroadcastDirectly",
    ()=>recordPushBroadcastDirectly,
    "rejectSeller",
    ()=>rejectSeller,
    "rejectSubscriptionPayment",
    ()=>rejectSubscriptionPayment,
    "revokeSeller",
    ()=>revokeSeller,
    "setSuspendedSellerInCache",
    ()=>setSuspendedSellerInCache,
    "suspendSeller",
    ()=>suspendSeller,
    "toggleCarouselSlide",
    ()=>toggleCarouselSlide,
    "toggleDeliveryLocation",
    ()=>toggleDeliveryLocation,
    "togglePartner",
    ()=>togglePartner,
    "updateCarouselSlide",
    ()=>updateCarouselSlide,
    "updateOrderStatusAdmin",
    ()=>updateOrderStatusAdmin,
    "updatePartner",
    ()=>updatePartner,
    "updateUserRoleAdmin",
    ()=>updateUserRoleAdmin,
    "uploadAdminMedia",
    ()=>uploadAdminMedia,
    "verifyAdminRole",
    ()=>verifyAdminRole
]);
/**
 * Service d'administration globale (SuperAdmin UIDT).
 * Permet la supervision globale de la plateforme, l'approbation/refus des candidatures
 * de vendeurs, la modération des produits et le calcul des métriques financières réelles.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/supabase.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/config/subscription.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$announcements$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/config/announcements.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$partners$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/config/partners.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$image$2d$compressor$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/utils/image-compressor.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$storage$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/storage-service.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$seller$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/seller-service.js [app-client] (ecmascript)");
;
;
;
;
;
;
function isRpcMissingError(error) {
    const code = String(error?.code || '');
    const msg = String(error?.message || '').toLowerCase();
    return code === '42883' || code === 'PGRST202' || msg.includes('could not find the function') || msg.includes('does not exist');
}
async function verifyAdminRole(userId) {
    if (!userId) return false;
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('role').eq('id', userId).maybeSingle();
        if (error || !data) return false;
        return data.role === 'superadmin';
    } catch  {
        return false;
    }
}
async function loginAdmin({ email, password }) {
    if (!email || !password) {
        throw new Error('Email et mot de passe requis.');
    }
    const { data: authData, error: authErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password
    });
    if (authErr) {
        throw new Error('Identifiants administrateur incorrects.');
    }
    const user = authData.user;
    const isAdmin = await verifyAdminRole(user.id);
    if (!isAdmin) {
        await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signOut();
        throw new Error('Accès refusé : ce compte ne possède pas les droits Super Administrateur.');
    }
    const { data: profile } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('*').eq('id', user.id).single();
    return {
        user,
        profile
    };
}
async function fetchGlobalMetrics() {
    try {
        // 1. Profils (vendeurs actifs et en attente)
        const { data: profiles, error: errProf } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('id, role, subscription_status, subscription_plan, subscription_expires_at, trial_ends_at');
        if (errProf) throw errProf;
        const allProfiles = profiles || [];
        const suspendedIds = getSuspendedSellersCache();
        const activeSellersCount = allProfiles.filter((p)=>(p.role === 'vendeur' || p.role === 'superadmin') && !suspendedIds.includes(p.id) && p.role !== 'vendeur_desactive' && p.role !== 'suspendu').length;
        const pendingSellersCount = allProfiles.filter((p)=>p.role === 'vendeur_pending').length;
        const suspendedSellersCount = allProfiles.filter((p)=>p.role === 'vendeur_desactive' || p.role === 'suspendu' || suspendedIds.includes(p.id)).length;
        // 1.b. Paiements d'abonnements et packs SasPay en attente de validation
        let pendingSubscriptionPaymentsCount = 0;
        try {
            const { count, error: countErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('seller_payments').select('*', {
                count: 'exact',
                head: true
            }).eq('status', 'pending');
            if (!countErr && typeof count === 'number') {
                pendingSubscriptionPaymentsCount = count;
            } else {
                const { data: pPays } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('seller_payments').select('id').eq('status', 'pending');
                pendingSubscriptionPaymentsCount = pPays ? pPays.length : 0;
            }
        } catch (e) {
            console.warn('[AdminService] Comptage seller_payments pending:', e);
        }
        const totalPendingApplicants = pendingSellersCount + pendingSubscriptionPaymentsCount;
        // 2. Commandes globales et CA réel
        let allOrders = [];
        let totalOrdersCount = 0;
        let totalDeliveredRevenue = 0;
        let statsV2 = null;
        if (__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FEATURE_FLAGS"].ADMIN_STATS_V2) {
            statsV2 = await fetchAdminGlobalStatsV2();
            totalOrdersCount = statsV2.total_count;
            totalDeliveredRevenue = statsV2.delivered_amount;
        } else {
            const { data: orders, error: errOrders } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').select('id, price, status, is_same_room');
            if (errOrders) throw errOrders;
            allOrders = orders || [];
            totalOrdersCount = allOrders.length;
            statsV2 = await fetchAdminGlobalStatsV2(allOrders);
            totalDeliveredRevenue = statsV2.delivered_amount;
        }
        // 3. Revenus Récurrents RÉELS des abonnements vendeurs (aucun montant arbitraire ou fictif)
        const now = new Date();
        let activePaidSubscriptionRevenue = 0;
        let activePaidSellersCount = 0;
        let trialSellersCount = 0;
        let expiredSellersCount = 0;
        allProfiles.forEach((p)=>{
            if (p.role === 'vendeur' && !suspendedIds.includes(p.id)) {
                const isPaidActive = p.subscription_status === 'active' && p.subscription_expires_at && new Date(p.subscription_expires_at) > now;
                if (isPaidActive) {
                    activePaidSellersCount++;
                    const planKey = (p.subscription_plan || 'starter').toLowerCase();
                    const planFee = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"][planKey]?.price || __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"].starter.price;
                    activePaidSubscriptionRevenue += planFee;
                } else if (p.subscription_status === 'trial' || p.trial_ends_at && new Date(p.trial_ends_at) > now) {
                    trialSellersCount++;
                } else {
                    expiredSellersCount++;
                }
            }
        });
        // Contrôle des transactions réellement enregistrées dans seller_payments
        let totalPaymentsCollected = 0;
        try {
            const { data: paymentsData } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('seller_payments').select('amount, status').in('status', [
                'success',
                'approved',
                'completed'
            ]);
            if (paymentsData && paymentsData.length > 0) {
                totalPaymentsCollected = paymentsData.reduce((sum, pay)=>sum + (Number(pay.amount) || 0), 0);
            }
        } catch (e) {
            console.warn('[AdminService] seller_payments non bloquant:', e);
        }
        // Le revenu réel des abonnements actifs : somme des forfaits réels des boutiques actuellement payantes (Pro 1 000 F / Business 2 000 F)
        // Ne doit pas être écrasé par seller_payments qui ne contient que les paiements automatisés en ligne
        const totalSubscriptionRevenue = activePaidSubscriptionRevenue > 0 ? activePaidSubscriptionRevenue : totalPaymentsCollected;
        return {
            activeSellersCount,
            pendingSellersCount,
            pendingSubscriptionPaymentsCount,
            totalPendingApplicants,
            suspendedSellersCount,
            totalOrdersCount,
            totalDeliveredRevenue,
            totalRealRevenue: (statsV2?.delivered_amount || 0) + (statsV2?.cancelled_amount || 0),
            totalSubscriptionRevenue,
            activePaidSellersCount,
            trialSellersCount,
            expiredSellersCount,
            totalPaymentsCollected,
            sellerMonthlyFee: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"].starter.price,
            statsV2
        };
    } catch (err) {
        console.error('[AdminService] Erreur fetchGlobalMetrics:', err);
        throw new Error('Impossible de charger les métriques globales.');
    }
}
async function fetchAdminGlobalStatsV2(cachedOrders = null) {
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('get_admin_global_stats_v2');
        if (!error && data && typeof data === 'object') {
            return {
                total_count: Number(data.total_count) || 0,
                total_amount: Number(data.total_amount) || 0,
                delivered_count: Number(data.delivered_count) || 0,
                delivered_amount: Number(data.delivered_amount) || 0,
                undelivered_count: Number(data.undelivered_count) || 0,
                undelivered_amount: Number(data.undelivered_amount) || 0,
                pending_count: Number(data.pending_count) || 0,
                pending_amount: Number(data.pending_amount) || 0,
                confirmed_count: Number(data.confirmed_count) || 0,
                confirmed_amount: Number(data.confirmed_amount) || 0,
                processing_count: Number(data.processing_count) || 0,
                processing_amount: Number(data.processing_amount) || 0,
                shipped_count: Number(data.shipped_count) || 0,
                shipped_amount: Number(data.shipped_amount) || 0,
                cancelled_count: Number(data.cancelled_count) || 0,
                cancelled_amount: Number(data.cancelled_amount) || 0,
                cancellation_rate: Number(data.cancellation_rate) || 0,
                delivery_rate: Number(data.delivery_rate) || 0,
                same_room_count: Number(data.same_room_count) || 0
            };
        }
    } catch (rpcErr) {
        console.warn('[AdminService] RPC get_admin_global_stats_v2 indisponible, calcul local:', rpcErr);
    }
    // Repli de secours : calcul en mémoire
    let ordersList = cachedOrders;
    if (!ordersList) {
        const { data: ords, error: ordErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').select('id, price, status, is_same_room');
        if (ordErr) {
            const { data: ordsFallback } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').select('id, price, status');
            ordersList = ordsFallback || [];
        } else {
            ordersList = ords || [];
        }
    }
    const all = ordersList || [];
    const totalCount = all.length;
    const totalAmount = all.reduce((sum, o)=>sum + (Number(o.price) || 0), 0);
    const delivered = all.filter((o)=>o.status === 'delivered');
    const deliveredCount = delivered.length;
    const deliveredAmount = delivered.reduce((sum, o)=>sum + (Number(o.price) || 0), 0);
    const pending = all.filter((o)=>o.status === 'pending');
    const pendingCount = pending.length;
    const pendingAmount = pending.reduce((sum, o)=>sum + (Number(o.price) || 0), 0);
    const confirmed = all.filter((o)=>o.status === 'confirmed');
    const confirmedCount = confirmed.length;
    const confirmedAmount = confirmed.reduce((sum, o)=>sum + (Number(o.price) || 0), 0);
    const processing = all.filter((o)=>o.status === 'processing');
    const processingCount = processing.length;
    const processingAmount = processing.reduce((sum, o)=>sum + (Number(o.price) || 0), 0);
    const shipped = all.filter((o)=>o.status === 'shipped');
    const shippedCount = shipped.length;
    const shippedAmount = shipped.reduce((sum, o)=>sum + (Number(o.price) || 0), 0);
    const undeliveredCount = pendingCount + confirmedCount + processingCount + shippedCount;
    const undeliveredAmount = pendingAmount + confirmedAmount + processingAmount + shippedAmount;
    const cancelled = all.filter((o)=>o.status === 'cancelled');
    const cancelledCount = cancelled.length;
    const cancelledAmount = cancelled.reduce((sum, o)=>sum + (Number(o.price) || 0), 0);
    const cancellationRate = totalCount > 0 ? Number((cancelledCount / totalCount * 100).toFixed(2)) : 0;
    const deliveryRate = totalCount > 0 ? Number((deliveredCount / totalCount * 100).toFixed(2)) : 0;
    const sameRoomCount = all.filter((o)=>Boolean(o.is_same_room)).length;
    return {
        total_count: totalCount,
        total_amount: totalAmount,
        delivered_count: deliveredCount,
        delivered_amount: deliveredAmount,
        undelivered_count: undeliveredCount,
        undelivered_amount: undeliveredAmount,
        pending_count: pendingCount,
        pending_amount: pendingAmount,
        confirmed_count: confirmedCount,
        confirmed_amount: confirmedAmount,
        processing_count: processingCount,
        processing_amount: processingAmount,
        shipped_count: shippedCount,
        shipped_amount: shippedAmount,
        cancelled_count: cancelledCount,
        cancelled_amount: cancelledAmount,
        cancellation_rate: cancellationRate,
        delivery_rate: deliveryRate,
        same_room_count: sameRoomCount
    };
}
function computeSellerOrderStats(orders = [], sellerId) {
    if (!sellerId) {
        return {
            totalOrders: 0,
            totalAmount: 0,
            deliveredCount: 0,
            deliveredAmount: 0,
            pendingCount: 0,
            pendingAmount: 0,
            cancelledCount: 0,
            cancelledAmount: 0,
            cancellationRate: 0,
            deliveryRate: 0,
            realRevenue: 0,
            realOrdersCount: 0
        };
    }
    const sellerOrders = (orders || []).filter((o)=>o.seller_id === sellerId || o.seller?.id === sellerId);
    const totalOrders = sellerOrders.length;
    const totalAmount = sellerOrders.reduce((sum, o)=>sum + (Number(o.price) || 0), 0);
    const deliveredOrders = sellerOrders.filter((o)=>o.status === 'delivered');
    const deliveredCount = deliveredOrders.length;
    const deliveredAmount = deliveredOrders.reduce((sum, o)=>sum + (Number(o.price) || 0), 0);
    const pendingOrders = sellerOrders.filter((o)=>[
            'pending',
            'confirmed',
            'processing',
            'shipped'
        ].includes(o.status));
    const pendingCount = pendingOrders.length;
    const pendingAmount = pendingOrders.reduce((sum, o)=>sum + (Number(o.price) || 0), 0);
    const cancelledOrders = sellerOrders.filter((o)=>o.status === 'cancelled');
    const cancelledCount = cancelledOrders.length;
    const cancelledBySellerCount = cancelledOrders.filter((o)=>o.cancelled_by === 'seller').length;
    const cancelledByBuyerCount = cancelledOrders.filter((o)=>o.cancelled_by === 'buyer').length;
    const cancelledAmount = cancelledOrders.reduce((sum, o)=>sum + (Number(o.price) || 0), 0);
    const cancellationRate = totalOrders > 0 ? Number((cancelledCount / totalOrders * 100).toFixed(1)) : 0;
    const deliveryRate = totalOrders > 0 ? Number((deliveredCount / totalOrders * 100).toFixed(1)) : 0;
    // Règle comptable : Chiffre d'Affaires Réel = Commandes Livrées + Commandes Annulées
    const realRevenue = deliveredAmount + cancelledAmount;
    const realOrdersCount = deliveredCount + cancelledCount;
    // Calcul des points de classement (+10 pts par commande livrée, -5 pts par commande annulée par le vendeur uniquement)
    const points = Math.max(0, deliveredCount * 10 - cancelledBySellerCount * 5);
    return {
        totalOrders,
        totalAmount,
        deliveredCount,
        deliveredAmount,
        pendingCount,
        pendingAmount,
        cancelledCount,
        cancelledBySellerCount,
        cancelledByBuyerCount,
        cancelledAmount,
        cancellationRate,
        deliveryRate,
        realRevenue,
        realOrdersCount,
        points
    };
}
function buildAllSellersStatsMap(orders = []) {
    const map = {};
    if (!Array.isArray(orders)) return map;
    orders.forEach((o)=>{
        const sId = o.seller_id || o.seller?.id;
        if (!sId) return;
        if (!map[sId]) {
            map[sId] = {
                totalOrders: 0,
                totalAmount: 0,
                deliveredCount: 0,
                deliveredAmount: 0,
                pendingCount: 0,
                pendingAmount: 0,
                cancelledCount: 0,
                cancelledBySellerCount: 0,
                cancelledByBuyerCount: 0,
                cancelledAmount: 0,
                cancellationRate: 0,
                deliveryRate: 0,
                realRevenue: 0,
                realOrdersCount: 0
            };
        }
        const stat = map[sId];
        const price = Number(o.price) || 0;
        stat.totalOrders++;
        stat.totalAmount += price;
        if (o.status === 'delivered') {
            stat.deliveredCount++;
            stat.deliveredAmount += price;
        } else if (o.status === 'cancelled') {
            stat.cancelledCount++;
            stat.cancelledAmount += price;
            if (o.cancelled_by === 'seller') {
                stat.cancelledBySellerCount++;
            } else if (o.cancelled_by === 'buyer') {
                stat.cancelledByBuyerCount++;
            }
        } else {
            stat.pendingCount++;
            stat.pendingAmount += price;
        }
    });
    Object.values(map).forEach((stat)=>{
        stat.realRevenue = stat.deliveredAmount + stat.cancelledAmount;
        stat.realOrdersCount = stat.deliveredCount + stat.cancelledCount;
        stat.points = Math.max(0, stat.deliveredCount * 10 - stat.cancelledBySellerCount * 5);
        if (stat.totalOrders > 0) {
            stat.cancellationRate = Number((stat.cancelledCount / stat.totalOrders * 100).toFixed(1));
            stat.deliveryRate = Number((stat.deliveredCount / stat.totalOrders * 100).toFixed(1));
        }
    });
    return map;
}
;
async function fetchPendingSellers() {
    try {
        let dbSellers = [];
        try {
            const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('*').eq('role', 'vendeur_pending').order('created_at', {
                ascending: false
            });
            if (!error && data) {
                dbSellers = data;
            }
        } catch (dbErr) {
            console.warn('[AdminService] Avertissement fetchPendingSellers DB:', dbErr);
        }
        // Récupérer et fusionner avec le cache de résilience des candidatures
        const cachedSellers = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$seller$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getPendingSellersCache"])();
        const mergedMap = new Map();
        // 1. Ajouter d'abord les profils DB
        for (const s of dbSellers){
            mergedMap.set(s.id, {
                ...s,
                subscription_plan: s.subscription_plan || 'starter',
                max_products: Number(s.max_products) || (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getMaxProductsForPlan"])(s.subscription_plan)
            });
        }
        // 2. Fusionner avec le cache local (enrichit ou ajoute si pas encore synchronisé en DB)
        for (const c of cachedSellers){
            if (mergedMap.has(c.id)) {
                mergedMap.set(c.id, {
                    ...c,
                    ...mergedMap.get(c.id),
                    shop_name: mergedMap.get(c.id).shop_name || c.shop_name,
                    shop_category: mergedMap.get(c.id).shop_category || c.shop_category,
                    subscription_plan: mergedMap.get(c.id).subscription_plan || c.subscription_plan || 'starter',
                    max_products: mergedMap.get(c.id).max_products || c.max_products || 5,
                    email: mergedMap.get(c.id).email || c.email
                });
            } else {
                mergedMap.set(c.id, {
                    ...c,
                    subscription_plan: c.subscription_plan || 'starter',
                    max_products: Number(c.max_products) || (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getMaxProductsForPlan"])(c.subscription_plan)
                });
            }
        }
        return Array.from(mergedMap.values());
    } catch (err) {
        console.error('[AdminService] Erreur fetchPendingSellers:', err);
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$seller$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getPendingSellersCache"])();
    }
}
const SUSPENDED_SELLERS_KEY = 'campus_market_suspended_sellers';
function getSuspendedSellersCache() {
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(SUSPENDED_SELLERS_KEY);
            return raw ? JSON.parse(raw) : [];
        }
    } catch  {}
    return [];
}
function setSuspendedSellerInCache(sellerId, isSuspended) {
    if (!sellerId) return;
    try {
        if (typeof localStorage !== 'undefined') {
            let list = getSuspendedSellersCache();
            if (isSuspended) {
                if (!list.includes(sellerId)) list.push(sellerId);
            } else {
                list = list.filter((id)=>id !== sellerId);
            }
            localStorage.setItem(SUSPENDED_SELLERS_KEY, JSON.stringify(list));
        }
    } catch  {}
}
function isSellerSuspended(seller) {
    if (!seller) return false;
    if (seller.is_suspended === true) return true;
    if (seller.role === 'vendeur_desactive' || seller.role === 'suspendu') return true;
    const suspendedIds = getSuspendedSellersCache();
    if (suspendedIds.includes(seller.id)) return true;
    return false;
}
async function ensureAdminSellerProfile(adminProfile) {
    if (!adminProfile) return null;
    if (adminProfile.role !== 'superadmin') return adminProfile;
    const needsUpdate = !adminProfile.shop_name || !adminProfile.subscription_plan || !adminProfile.max_products;
    const defaultShopName = adminProfile.shop_name || `${adminProfile.prenom || 'Admin'} UIDT Shop`;
    const enriched = {
        ...adminProfile,
        shop_name: defaultShopName,
        subscription_plan: adminProfile.subscription_plan || 'pro',
        max_products: adminProfile.max_products || 20,
        is_open: adminProfile.is_open !== false,
        shop_category: adminProfile.shop_category || 'autres',
        description: adminProfile.description || 'Boutique officielle de l\'administration UIDT'
    };
    if (needsUpdate && __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"]) {
        try {
            await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
                shop_name: enriched.shop_name,
                subscription_plan: enriched.subscription_plan,
                max_products: enriched.max_products,
                is_open: enriched.is_open,
                shop_category: enriched.shop_category,
                description: enriched.description
            }).eq('id', adminProfile.id);
        } catch (err) {
            console.warn('[AdminService] Note mise à jour profil vendeur admin:', err);
        }
    }
    return enriched;
}
async function fetchActiveSellers() {
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('*').in('role', [
            'vendeur',
            'vendeur_desactive',
            'suspendu',
            'superadmin'
        ]).order('created_at', {
            ascending: false
        });
        if (error) throw error;
        const sellers = data || [];
        const suspendedIds = getSuspendedSellersCache();
        return sellers.map((s)=>{
            const isSuperAdmin = s.role === 'superadmin';
            const suspended = !isSuperAdmin && (s.is_suspended === true || s.role === 'vendeur_desactive' || s.role === 'suspendu' || suspendedIds.includes(s.id));
            if (suspended) {
                setSuspendedSellerInCache(s.id, true);
                return {
                    ...s,
                    is_suspended: true,
                    role: s.role === 'vendeur' ? 'vendeur_desactive' : s.role,
                    is_open: false
                };
            }
            if (isSuperAdmin) {
                return {
                    ...s,
                    shop_name: s.shop_name || `${s.prenom || 'Admin'} UIDT Shop`,
                    subscription_plan: s.subscription_plan || 'pro',
                    max_products: s.max_products || 20,
                    is_open: s.is_open !== false,
                    shop_category: s.shop_category || 'autres',
                    isAdminSeller: true
                };
            }
            return s;
        });
    } catch (err) {
        console.error('[AdminService] Erreur fetchActiveSellers:', err);
        throw err;
    }
}
async function approveSeller(sellerId) {
    if (!sellerId) throw new Error('ID vendeur manquant.');
    // Récupérer le plan de la candidature pour le conserver lors de la validation
    const cachedList = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$seller$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getPendingSellersCache"])();
    const cached = cachedList.find((s)=>s.id === sellerId);
    const plan = cached?.subscription_plan || 'starter';
    const validPlan = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"][plan] ? plan : 'starter';
    const maxProducts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getMaxProductsForPlan"])(validPlan);
    const nowIso = new Date().toISOString();
    const trialEndIso = new Date(Date.now() + __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FREE_TRIAL_CONFIG"].durationDays * 24 * 60 * 60 * 1000).toISOString();
    // 1. Nettoyer le cache local de candidature en attente
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$seller$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["removePendingSellerCache"])(sellerId);
    let updated = null;
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
            role: 'vendeur',
            is_open: true,
            subscription_plan: validPlan,
            max_products: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FREE_TRIAL_CONFIG"].maxProducts,
            subscription_status: 'trial',
            trial_started_at: nowIso,
            trial_ends_at: trialEndIso
        }).eq('id', sellerId).select();
        if (!error && data?.length) {
            updated = data[0];
        }
    } catch  {}
    if (!updated) {
        // Fallback sans colonnes étendues si migration non encore effectuée
        try {
            const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
                role: 'vendeur',
                is_open: true
            }).eq('id', sellerId).select();
            if (!error && data?.length) {
                updated = data[0];
            } else if (error) {
                console.warn(`[AdminService] Avertissement approbation DB: ${error.message}`);
            }
        } catch  {}
    }
    if (!updated) {
        updated = {
            id: sellerId,
            ...cached || {},
            role: 'vendeur',
            is_open: true,
            subscription_plan: plan,
            max_products: maxProducts
        };
    }
    return updated;
}
async function rejectSeller(sellerId) {
    if (!sellerId) throw new Error('ID vendeur manquant.');
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$seller$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["removePendingSellerCache"])(sellerId);
    const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
        role: 'acheteur'
    }).eq('id', sellerId).select();
    if (error) {
        console.warn(`[AdminService] Avertissement rejet DB: ${error.message}`);
    }
    return data && data[0] || {
        id: sellerId,
        role: 'acheteur'
    };
}
async function suspendSeller(sellerId, suspend = true) {
    if (!sellerId) throw new Error('ID vendeur manquant.');
    // 🔒 Règle de protection mutuelle : Impossible de suspendre un SuperAdmin
    const { data: targetProf } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('role, shop_name').eq('id', sellerId).maybeSingle();
    if (targetProf?.role === 'superadmin') {
        throw new Error('Action non autorisée : Les comptes SuperAdmin sont protégés et ne peuvent pas être suspendus.');
    }
    const isSellerAccount = targetProf?.role === 'vendeur' || targetProf?.role === 'vendeur_desactive' || targetProf?.role === 'vendeur_pending' || Boolean(targetProf?.shop_name);
    const targetRole = suspend ? isSellerAccount ? 'vendeur_desactive' : 'suspendu' : isSellerAccount ? 'vendeur' : 'acheteur';
    const isOpen = suspend ? false : isSellerAccount;
    // Synchronisation immédiate du cache local (résilience hors-ligne / avant migration)
    setSuspendedSellerInCache(sellerId, suspend);
    // 0. Voie autoritaire côté serveur : RPC SECURITY DEFINER
    const { data: rpcData, error: rpcErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('admin_set_seller_suspension', {
        p_seller_id: sellerId,
        p_suspend: Boolean(suspend)
    });
    if (!rpcErr && rpcData) {
        return rpcData;
    }
    if (rpcErr && !isRpcMissingError(rpcErr) && !String(rpcErr.message || '').toLowerCase().includes('check constraint')) {
        throw new Error(`Échec de mise à jour du statut: ${rpcErr.message}`);
    }
    // 1. Tentative avec is_suspended et rôle (schéma complet)
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
            is_suspended: suspend,
            role: targetRole,
            is_open: isOpen
        }).eq('id', sellerId).select();
        if (!error && data?.length) {
            return data[0];
        }
    } catch  {}
    // 2. Tentative avec rôle et is_open (si is_suspended n'est pas encore migré)
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
            role: targetRole,
            is_open: isOpen
        }).eq('id', sellerId).select();
        if (!error && data?.length) {
            return data[0];
        }
    } catch  {}
    // 3. Repli avec is_open seul si la contrainte check bloque le rôle
    const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
        is_open: isOpen,
        is_suspended: Boolean(suspend)
    }).eq('id', sellerId).select();
    if (error) {
        throw new Error(`Échec de mise à jour du statut: ${error.message}`);
    }
    return data && data[0] || {
        id: sellerId,
        role: targetRole,
        is_open: isOpen,
        is_suspended: suspend
    };
}
async function revokeSeller(sellerId) {
    if (!sellerId) throw new Error('ID vendeur manquant.');
    // 🔒 Règle de protection mutuelle : Impossible de rétrograder un SuperAdmin
    const { data: targetProf } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('role').eq('id', sellerId).maybeSingle();
    if (targetProf?.role === 'superadmin') {
        throw new Error('Action non autorisée : Les comptes SuperAdmin sont protégés et ne peuvent pas être rétrogradés.');
    }
    setSuspendedSellerInCache(sellerId, false);
    // 0. Voie autoritaire côté serveur : RPC SECURITY DEFINER
    const { data: rpcData, error: rpcErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('admin_update_user_role', {
        p_target_user_id: sellerId,
        p_new_role: 'acheteur'
    });
    if (!rpcErr && rpcData) {
        return rpcData;
    }
    if (rpcErr && !isRpcMissingError(rpcErr)) {
        throw new Error(`Échec de rétrogradation: ${rpcErr.message}`);
    }
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
            role: 'acheteur',
            is_open: false,
            is_suspended: false
        }).eq('id', sellerId).select().single();
        if (!error && data) return data;
    } catch  {}
    const { data: fbData, error: fbErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
        role: 'acheteur',
        is_open: false
    }).eq('id', sellerId).select().single();
    if (fbErr) {
        throw new Error(`Échec de rétrogradation: ${fbErr.message}`);
    }
    return fbData;
}
async function deleteSellerAccount(sellerId) {
    if (!sellerId) throw new Error('ID vendeur manquant.');
    // 🔒 Règle de protection mutuelle : Impossible de supprimer un SuperAdmin depuis l'application
    const { data: targetProf } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('role').eq('id', sellerId).maybeSingle();
    if (targetProf?.role === 'superadmin') {
        throw new Error("Action non autorisée : Les comptes SuperAdmin sont protégés et ne peuvent pas être supprimés depuis l'application.");
    }
    setSuspendedSellerInCache(sellerId, false);
    const { error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').delete().eq('id', sellerId);
    if (error) {
        throw new Error(`Échec de suppression du compte: ${error.message}`);
    }
    return true;
}
async function deleteProductAdmin(productId) {
    if (!productId) throw new Error('ID produit manquant.');
    const { error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('products').delete().eq('id', productId);
    if (error) {
        throw new Error(`Échec de suppression du produit: ${error.message}`);
    }
    return true;
}
async function fetchAllProductsAdmin() {
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('products').select('*, seller:seller_id(id, prenom, nom, telephone)').order('created_at', {
            ascending: false
        });
        if (error) throw error;
        return data || [];
    } catch (err) {
        console.error('[AdminService] Erreur fetchAllProductsAdmin:', err);
        throw err;
    }
}
async function fetchAllOrdersAdmin() {
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').select('*, product:product_id(id, title, image_url, price, category), seller:seller_id(id, prenom, nom, telephone, shop_name)').order('created_at', {
            ascending: false
        }).limit(200);
        if (error) throw error;
        return data || [];
    } catch (err) {
        console.error('[AdminService] Erreur fetchAllOrdersAdmin:', err);
        throw err;
    }
}
const DEFAULT_DELIVERY_LOCATIONS = [
    {
        id: 'def-0a',
        name: 'Pavillon A',
        is_active: true
    },
    {
        id: 'def-0b',
        name: 'Pavillon B',
        is_active: true
    },
    {
        id: 'def-0c',
        name: '1000 lits',
        is_active: true
    },
    {
        id: 'def-1',
        name: 'Pavillon A1',
        is_active: true
    },
    {
        id: 'def-2',
        name: 'Pavillon A2',
        is_active: true
    },
    {
        id: 'def-3',
        name: 'Pavillon A3',
        is_active: true
    },
    {
        id: 'def-4',
        name: 'Pavillon A4',
        is_active: true
    },
    {
        id: 'def-5',
        name: 'Pavillon B1',
        is_active: true
    },
    {
        id: 'def-6',
        name: 'Pavillon B2',
        is_active: true
    },
    {
        id: 'def-7',
        name: 'Pavillon C',
        is_active: true
    },
    {
        id: 'def-8',
        name: 'Jardin Social',
        is_active: true
    },
    {
        id: 'def-9',
        name: 'Bibliothèque Universitaire (BU)',
        is_active: true
    },
    {
        id: 'def-10',
        name: 'Salles de cours / Espaces communs',
        is_active: true
    }
];
async function fetchDeliveryLocations(includeInactive = false) {
    try {
        let query = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('delivery_locations').select('*').order('name', {
            ascending: true
        });
        if (!includeInactive) {
            query = query.eq('is_active', true);
        }
        const { data, error } = await query;
        if (error || !data || data.length === 0) {
            return includeInactive ? DEFAULT_DELIVERY_LOCATIONS : DEFAULT_DELIVERY_LOCATIONS.filter((l)=>l.is_active);
        }
        return data;
    } catch  {
        return includeInactive ? DEFAULT_DELIVERY_LOCATIONS : DEFAULT_DELIVERY_LOCATIONS.filter((l)=>l.is_active);
    }
}
async function addDeliveryLocation({ name, category = 'pavillon' }) {
    if (!name || !name.trim()) throw new Error('Le nom du lieu est requis.');
    const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('delivery_locations').insert([
        {
            name: name.trim(),
            category,
            is_active: true
        }
    ]).select().single();
    if (error) {
        throw new Error(`Échec d'ajout du lieu : ${error.message}`);
    }
    return data;
}
async function toggleDeliveryLocation(id, isActive) {
    if (!id) throw new Error('ID lieu manquant.');
    const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('delivery_locations').update({
        is_active: isActive
    }).eq('id', id).select().single();
    if (error) {
        throw new Error(`Échec de modification du statut : ${error.message}`);
    }
    return data;
}
async function deleteDeliveryLocation(id) {
    if (!id) throw new Error('ID lieu manquant.');
    const { error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('delivery_locations').delete().eq('id', id);
    if (error) {
        throw new Error(`Échec de suppression du lieu : ${error.message}`);
    }
    return true;
}
async function updateOrderStatusAdmin(orderId, newStatus) {
    if (!orderId) throw new Error('ID commande requis.');
    const VALID_STATUSES = [
        'pending',
        'confirmed',
        'processing',
        'shipped',
        'delivered',
        'cancelled'
    ];
    if (!VALID_STATUSES.includes(newStatus)) {
        throw new Error(`Statut invalide : ${newStatus}`);
    }
    const updatePayload = {
        status: newStatus
    };
    if (newStatus === 'cancelled') {
        updatePayload.cancelled_by = 'admin';
    }
    let { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').update(updatePayload).eq('id', orderId).select().single();
    if (error) {
        // Fallback gracieux si la colonne cancelled_by n'existe pas encore en base distante
        if (error.message?.includes('cancelled_by') || error.code === '42703') {
            const fallbackRes = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').update({
                status: newStatus
            }).eq('id', orderId).select().single();
            if (fallbackRes.error) {
                throw new Error(`Échec de mise à jour du statut : ${fallbackRes.error.message}`);
            }
            return fallbackRes.data;
        }
        throw new Error(`Échec de mise à jour du statut : ${error.message}`);
    }
    return data;
}
async function fetchAllProfilesAdmin() {
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('*').order('created_at', {
            ascending: false
        });
        if (error) throw error;
        return data || [];
    } catch (err) {
        console.error('[AdminService] Erreur fetchAllProfilesAdmin:', err);
        return [];
    }
}
async function updateUserRoleAdmin(userId, newRole) {
    if (!userId || !newRole) throw new Error('ID et rôle requis.');
    // 🔒 Règle de protection mutuelle : Impossible de modifier un SuperAdmin ou de nommer un SuperAdmin depuis le front
    const { data: targetProf } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('role').eq('id', userId).maybeSingle();
    if (targetProf?.role === 'superadmin') {
        throw new Error("Action non autorisée : Les droits d'un SuperAdmin ne peuvent être modifiés que directement depuis le SQL Editor de Supabase.");
    }
    if (newRole === 'superadmin') {
        throw new Error("Action non autorisée : La nomination au rôle SuperAdmin s'effectue exclusivement depuis le SQL Editor de Supabase.");
    }
    // Voie autoritaire côté serveur : RPC SECURITY DEFINER
    const { data: rpcData, error: rpcErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('admin_update_user_role', {
        p_target_user_id: userId,
        p_new_role: newRole
    });
    if (!rpcErr && rpcData) {
        return rpcData;
    }
    if (rpcErr && !isRpcMissingError(rpcErr)) {
        throw new Error(`Échec de modification du rôle : ${rpcErr.message}`);
    }
    const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
        role: newRole
    }).eq('id', userId).select().single();
    if (error) {
        throw new Error(`Échec de modification du rôle : ${error.message}`);
    }
    return data;
}
async function grantSellerTrialExtension(sellerId, extraDays = 7) {
    if (!sellerId) throw new Error('ID vendeur requis.');
    // 🔒 Les SuperAdmins ont déjà un accès illimité permanent
    const { data: targetProf } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('role').eq('id', sellerId).maybeSingle();
    if (targetProf?.role === 'superadmin') {
        throw new Error("Action sans objet : Les comptes SuperAdmin disposent déjà d'un accès illimité permanent.");
    }
    const { data: rpcData, error: rpcErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('admin_grant_trial_extension', {
        p_seller_id: sellerId,
        p_extra_days: extraDays
    });
    if (!rpcErr && rpcData) {
        return rpcData;
    }
    if (rpcErr && !isRpcMissingError(rpcErr)) {
        throw new Error(`Échec de l'extension d'essai: ${rpcErr.message}`);
    }
    const newTrialEnd = new Date(Date.now() + extraDays * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
        subscription_status: 'trial',
        trial_ends_at: newTrialEnd,
        is_open: true
    }).eq('id', sellerId).select().single();
    if (error) {
        throw new Error(`Échec de l'extension d'essai: ${error.message}`);
    }
    return data;
}
async function manuallyActivateSubscription(sellerId, plan = 'starter', durationDays = null) {
    if (!sellerId) throw new Error('ID vendeur requis.');
    // 🔒 Les SuperAdmins ont déjà un accès illimité permanent
    const { data: targetProf } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('role').eq('id', sellerId).maybeSingle();
    if (targetProf?.role === 'superadmin') {
        throw new Error("Action sans objet : Les comptes SuperAdmin disposent déjà d'un accès illimité permanent.");
    }
    let validPlan = 'starter';
    const cleanPlan = String(plan || '').trim().toLowerCase();
    if (cleanPlan === 'pro' || cleanPlan === 'business' || cleanPlan === 'pack_business' || cleanPlan === '2000') {
        validPlan = 'pro'; // Pack Business (2 000 FCFA, 10 articles, 1 promo/semaine)
    } else {
        validPlan = 'starter'; // Pack Pro (1 000 FCFA, 5 articles, 1 promo/mois)
    }
    const maxProducts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getMaxProductsForPlan"])(validPlan);
    const finalDurationDays = durationDays || 30;
    const { data: rpcData, error: rpcErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('admin_activate_subscription', {
        p_seller_id: sellerId,
        p_plan: validPlan,
        p_duration_days: finalDurationDays,
        p_max_products: maxProducts
    });
    if (!rpcErr && rpcData) {
        return rpcData;
    }
    if (rpcErr && !isRpcMissingError(rpcErr)) {
        throw new Error(`Échec de l'activation d'abonnement: ${rpcErr.message}`);
    }
    const expiresAt = new Date(Date.now() + finalDurationDays * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
        subscription_status: 'active',
        subscription_plan: validPlan,
        pack_actuel: validPlan,
        max_products: maxProducts,
        subscription_expires_at: expiresAt,
        last_payment_date: new Date().toISOString(),
        last_payment_id: 'manual_admin',
        is_open: true,
        is_suspended: false
    }).eq('id', sellerId).select().single();
    if (error) {
        throw new Error(`Échec de l'activation d'abonnement: ${error.message}`);
    }
    return data;
}
async function adminResetSellerPassword(sellerId) {
    if (!sellerId) throw new Error('ID vendeur manquant.');
    // 🔒 Règle de protection mutuelle : Impossible de réinitialiser le mot de passe d'un SuperAdmin
    const { data: targetProf } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('role').eq('id', sellerId).maybeSingle();
    if (targetProf?.role === 'superadmin') {
        throw new Error("Action non autorisée : Le mot de passe d'un compte SuperAdmin ne peut pas être réinitialisé via cette interface.");
    }
    if (typeof fetch === 'undefined') {
        throw new Error("La réinitialisation du mot de passe requiert l'endpoint serveur /api/admin-reset-password.");
    }
    const { data: { session } } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getSession();
    const res = await fetch('/api/admin-reset-password', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...session?.access_token ? {
                'Authorization': `Bearer ${session.access_token}`
            } : {}
        },
        body: JSON.stringify({
            sellerId
        })
    });
    const body = await res.json().catch(()=>({}));
    if (!res.ok || !body?.success || !body?.temporaryPassword) {
        throw new Error(body?.error || 'Échec de la réinitialisation du mot de passe. Vérifiez vos permissions Super Administrateur.');
    }
    return {
        success: true,
        sellerId,
        temporaryPassword: body.temporaryPassword
    };
}
async function fetchPendingSubscriptionPayments() {
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('seller_payments').select('*, seller:seller_id(id, prenom, nom, email, telephone, role, subscription_plan, subscription_status, shop_name)').eq('status', 'pending').order('created_at', {
            ascending: false
        });
        if (error) {
            console.warn('[AdminService] Note fetchPendingSubscriptionPayments:', error.message);
            return [];
        }
        const payments = data || [];
        // Résolution résiliente des informations vendeurs si la relation seller n'est pas jointe
        const missingSellerPayments = payments.filter((p)=>!p.seller && p.seller_id);
        if (missingSellerPayments.length > 0) {
            try {
                const missingIds = [
                    ...new Set(missingSellerPayments.map((p)=>p.seller_id))
                ];
                const { data: profs } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('id, prenom, nom, email, telephone, role, subscription_plan, subscription_status, shop_name').in('id', missingIds);
                if (profs && profs.length > 0) {
                    const profMap = new Map(profs.map((pr)=>[
                            pr.id,
                            pr
                        ]));
                    payments.forEach((p)=>{
                        if (!p.seller && p.seller_id && profMap.has(p.seller_id)) {
                            p.seller = profMap.get(p.seller_id);
                        }
                    });
                }
            } catch (fallbackErr) {
                console.warn('[AdminService] Fallback profils manquants seller_payments:', fallbackErr);
            }
        }
        return payments;
    } catch (err) {
        console.error('[AdminService] Erreur fetchPendingSubscriptionPayments:', err);
        return [];
    }
}
async function approveSubscriptionPayment(paymentId) {
    if (!paymentId) throw new Error('ID de paiement requis.');
    // 1. Tenter via la RPC sécurisée admin_approve_subscription_payment
    let rpcSuccess = false;
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('admin_approve_subscription_payment', {
            target_payment_id: paymentId,
            duration_days: 30
        });
        if (!error && data) {
            rpcSuccess = true;
        }
    } catch  {}
    // 2. Récupérer la transaction seller_payments
    const { data: payment, error: pErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('seller_payments').select('*').eq('id', paymentId).single();
    if (pErr || !payment) {
        if (rpcSuccess) return {
            success: true
        };
        throw new Error('Paiement introuvable.');
    }
    // 3. Activer l'abonnement du vendeur pour 30 jours
    await manuallyActivateSubscription(payment.seller_id, payment.plan || 'starter', 30);
    // 4. Si le compte vendeur était en attente d'adhésion ('vendeur_pending'), valider son statut
    try {
        const { data: currentProf } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('id, role').eq('id', payment.seller_id).maybeSingle();
        if (currentProf && currentProf.role === 'vendeur_pending') {
            await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
                role: 'vendeur',
                is_open: true
            }).eq('id', payment.seller_id);
        }
    } catch (roleErr) {
        console.warn('[AdminService] Note promotion vendeur_pending vers vendeur:', roleErr);
    }
    // 5. Nettoyer le cache local de candidature si présent
    try {
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$seller$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["removePendingSellerCache"])(payment.seller_id);
    } catch  {}
    // 6. Mettre à jour le statut du paiement à 'success'
    const { data: updatedPay, error: uErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('seller_payments').update({
        status: 'success',
        metadata: {
            ...payment.metadata || {},
            approved_at: new Date().toISOString(),
            approved_via: 'superadmin_dashboard'
        },
        updated_at: new Date().toISOString()
    }).eq('id', paymentId).select().single();
    if (uErr) {
        console.warn('[AdminService] Note mise à jour statut paiement:', uErr.message);
    }
    return {
        success: true,
        payment: updatedPay || payment
    };
}
async function rejectSubscriptionPayment(paymentId, reason = '') {
    if (!paymentId) throw new Error('ID de paiement requis.');
    // 1. Tenter via la RPC sécurisée admin_reject_subscription_payment
    let rpcSuccess = false;
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('admin_reject_subscription_payment', {
            target_payment_id: paymentId,
            rejection_reason: reason || 'Paiement non constaté ou référence invalide.'
        });
        if (!error && data) {
            rpcSuccess = true;
        }
    } catch  {}
    if (rpcSuccess) {
        return {
            success: true
        };
    }
    // 2. Repli côté service
    const { data: updatedPay, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('seller_payments').update({
        status: 'failed',
        metadata: {
            rejected_at: new Date().toISOString(),
            rejection_reason: reason || 'Paiement non constaté ou référence invalide.'
        },
        updated_at: new Date().toISOString()
    }).eq('id', paymentId).select().single();
    if (error) throw new Error(`Échec du rejet : ${error.message}`);
    return {
        success: true,
        payment: updatedPay
    };
}
async function fetchCarouselSlides(includeInactive = false) {
    try {
        let query = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('carousel_slides').select('*').order('display_order', {
            ascending: true
        }).order('created_at', {
            ascending: false
        });
        if (!includeInactive) {
            query = query.eq('is_active', true);
        }
        const { data, error } = await query;
        if (error || !data || data.length === 0) {
            return includeInactive ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$announcements$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_CAROUSEL_SLIDES"] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$announcements$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_CAROUSEL_SLIDES"].filter((s)=>s.is_active);
        }
        return data;
    } catch  {
        return includeInactive ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$announcements$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_CAROUSEL_SLIDES"] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$announcements$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_CAROUSEL_SLIDES"].filter((s)=>s.is_active);
    }
}
async function addCarouselSlide(slideData) {
    if (!slideData.title?.trim()) {
        throw new Error('Le titre de la diapositive est obligatoire.');
    }
    const payload = {
        title: slideData.title.trim(),
        subtitle: slideData.subtitle?.trim() || '',
        slide_type: slideData.slide_type || 'annonce',
        badge: slideData.badge?.trim() || __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$announcements$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CAROUSEL_TYPES"][slideData.slide_type]?.defaultBadge || '📢 Info Campus',
        image_url: slideData.image_url?.trim() || '',
        link_url: slideData.link_url?.trim() || '#catalog',
        link_text: slideData.link_text?.trim() || 'Découvrir',
        display_order: parseInt(slideData.display_order, 10) || 0,
        is_active: slideData.is_active !== false
    };
    const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('carousel_slides').insert([
        payload
    ]).select().single();
    if (error) {
        throw new Error(`Échec d'ajout de la diapositive : ${error.message}`);
    }
    return data;
}
async function updateCarouselSlide(id, updates) {
    if (!id) throw new Error('ID diapositive manquant.');
    const payload = {
        ...updates
    };
    if (payload.title) payload.title = payload.title.trim();
    if (payload.subtitle) payload.subtitle = payload.subtitle.trim();
    if (payload.display_order !== undefined) payload.display_order = parseInt(payload.display_order, 10) || 0;
    const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('carousel_slides').update(payload).eq('id', id).select().single();
    if (error) {
        throw new Error(`Échec de mise à jour de la diapositive : ${error.message}`);
    }
    return data;
}
async function toggleCarouselSlide(id, isActive) {
    return updateCarouselSlide(id, {
        is_active: isActive
    });
}
async function deleteCarouselSlide(id) {
    if (!id) throw new Error('ID diapositive manquant.');
    const { error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('carousel_slides').delete().eq('id', id);
    if (error) {
        throw new Error(`Échec de suppression de la diapositive : ${error.message}`);
    }
    return true;
}
async function fetchPartners(includeInactive = false) {
    try {
        let query = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('partners').select('*').order('display_order', {
            ascending: true
        }).order('created_at', {
            ascending: false
        });
        if (!includeInactive) {
            query = query.eq('is_active', true);
        }
        const { data, error } = await query;
        if (error || !data || data.length === 0) {
            return includeInactive ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$partners$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_PARTNERS"] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$partners$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_PARTNERS"].filter((p)=>p.is_active);
        }
        return data;
    } catch  {
        return includeInactive ? __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$partners$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_PARTNERS"] : __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$partners$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["DEFAULT_PARTNERS"].filter((p)=>p.is_active);
    }
}
async function addPartner(partnerData) {
    if (!partnerData.name?.trim()) {
        throw new Error('Le nom du partenaire est obligatoire.');
    }
    const ALLOWED_CATEGORIES = new Set([
        'amicale',
        'payment',
        'local_business',
        'sponsor',
        'autre'
    ]);
    const category = ALLOWED_CATEGORIES.has(partnerData.category) ? partnerData.category : 'autre';
    const catConfig = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$partners$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PARTNER_CATEGORIES"][category] || __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$partners$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PARTNER_CATEGORIES"].autre;
    const payload = {
        name: partnerData.name.trim(),
        category,
        category_label: partnerData.category_label?.trim() || catConfig.label,
        logo_url: partnerData.logo_url?.trim() || '',
        description: partnerData.description?.trim() || '',
        perk: partnerData.perk?.trim() || '',
        badge: partnerData.badge?.trim() || 'Partenaire Officiel',
        website_url: partnerData.website_url?.trim() || '',
        whatsapp_phone: partnerData.whatsapp_phone?.trim() || '',
        display_order: parseInt(partnerData.display_order, 10) || 0,
        is_active: partnerData.is_active !== false
    };
    let { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('partners').insert([
        payload
    ]).select().single();
    // Repli résilient si la colonne whatsapp_phone n'a pas encore été migrée sur Supabase
    if (error && (error.message?.includes('whatsapp_phone') || error.code === 'PGRST204')) {
        console.warn('[AdminService] Colonne whatsapp_phone non détectée, repli sans ce champ:', error.message);
        const { whatsapp_phone, ...fallbackPayload } = payload;
        const retry = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('partners').insert([
            fallbackPayload
        ]).select().single();
        data = retry.data;
        error = retry.error;
    }
    if (error) {
        throw new Error(`Échec d'ajout du partenaire : ${error.message}`);
    }
    return data;
}
async function updatePartner(id, updates) {
    if (!id) throw new Error('ID partenaire manquant.');
    const payload = {
        ...updates
    };
    if (payload.name) payload.name = payload.name.trim();
    if (payload.description) payload.description = payload.description.trim();
    if (payload.perk) payload.perk = payload.perk.trim();
    if (payload.whatsapp_phone !== undefined) payload.whatsapp_phone = String(payload.whatsapp_phone || '').trim();
    if (payload.display_order !== undefined) payload.display_order = parseInt(payload.display_order, 10) || 0;
    let { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('partners').update(payload).eq('id', id).select().single();
    // Repli résilient si la colonne whatsapp_phone n'est pas encore présente
    if (error && (error.message?.includes('whatsapp_phone') || error.code === 'PGRST204')) {
        console.warn('[AdminService] Colonne whatsapp_phone non détectée, repli update sans ce champ:', error.message);
        const { whatsapp_phone, ...fallbackPayload } = payload;
        const retry = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('partners').update(fallbackPayload).eq('id', id).select().single();
        data = retry.data;
        error = retry.error;
    }
    if (error) {
        throw new Error(`Échec de mise à jour du partenaire : ${error.message}`);
    }
    return data;
}
async function togglePartner(id, isActive) {
    return updatePartner(id, {
        is_active: isActive
    });
}
async function deletePartner(id) {
    if (!id) throw new Error('ID partenaire manquant.');
    const { error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('partners').delete().eq('id', id);
    if (error) {
        throw new Error(`Échec de suppression du partenaire : ${error.message}`);
    }
    return true;
}
async function uploadAdminMedia(file, folder = 'carousel') {
    if (!file) throw new Error('Aucun fichier fourni.');
    const isCarousel = folder === 'carousel';
    const publicUrl = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$storage$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["uploadMediaFile"])(file, {
        folder,
        filename: Math.random().toString(36).substring(2, 7),
        maxWidth: isCarousel ? 1200 : 400,
        maxHeight: isCarousel ? 675 : 400,
        quality: isCarousel ? 0.78 : 0.8,
        context: isCarousel ? 'carousel' : 'partner'
    });
    if (!publicUrl) {
        throw new Error("Échec de l'upload du média.");
    }
    return publicUrl;
}
async function broadcastPushNotification({ title, body, url = '/', targetAudience = 'all' } = {}) {
    const cleanTitle = (title || '').trim();
    const cleanBody = (body || '').trim();
    let cleanUrl = (url || '/').trim() || '/';
    if (cleanUrl.startsWith('#')) {
        cleanUrl = `/${cleanUrl}`;
    }
    if (!cleanTitle || cleanTitle.length < 3 || cleanTitle.length > 80) {
        throw new Error('Le titre est obligatoire (entre 3 et 80 caractères).');
    }
    if (!cleanBody || cleanBody.length < 5 || cleanBody.length > 250) {
        throw new Error('Le message est obligatoire (entre 5 et 250 caractères).');
    }
    const { data: { session } } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getSession();
    if (!session || !session.access_token) {
        throw new Error('Authentification requise. Veuillez vous reconnecter en tant que Super Administrateur.');
    }
    const response = await fetch('/api/admin-broadcast-push', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
            title: cleanTitle,
            body: cleanBody,
            url: cleanUrl,
            targetAudience
        })
    });
    const result = await response.json().catch(()=>({}));
    if (!response.ok) {
        throw new Error(result.error || `Erreur lors de la diffusion push (Code ${response.status})`);
    }
    // Filet de sécurité résilient : si l'API n'a pas renvoyé le record sauvegardé, tenter l'enregistrement direct
    if (!result.broadcast) {
        const fallbackBroadcast = await recordPushBroadcastDirectly({
            title: cleanTitle,
            body: cleanBody,
            url: cleanUrl,
            targetAudience,
            sentCount: result.sentCount || 0,
            failureCount: result.failureCount || 0,
            cleanedStaleCount: result.cleanedStaleCount || 0
        }).catch(()=>null);
        if (fallbackBroadcast) {
            result.broadcast = fallbackBroadcast;
            result.historyError = null;
        } else if (!result.historyError) {
            result.historyError = 'Enregistrement dans push_broadcasts impossible (vérifiez la migration SQL et les droits RLS).';
        }
    }
    return result;
}
async function recordPushBroadcastDirectly({ title, body, url = '/', targetAudience = 'all', sentCount = 0, failureCount = 0, cleanedStaleCount = 0 } = {}) {
    try {
        const { data: { user } } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getUser();
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('push_broadcasts').insert({
            admin_id: user?.id || null,
            title: (title || '').trim(),
            body: (body || '').trim(),
            url: (url || '/').trim(),
            target_audience: targetAudience,
            sent_count: sentCount,
            failure_count: failureCount,
            cleaned_stale_count: cleanedStaleCount
        }).select();
        if (error) {
            console.warn('[AdminService] Échec enregistrement direct push_broadcasts:', error.message);
            return null;
        }
        return data && data[0] ? data[0] : null;
    } catch (err) {
        console.warn('[AdminService] Exception recordPushBroadcastDirectly:', err.message);
        return null;
    }
}
async function fetchPushBroadcasts({ throwOnError = false } = {}) {
    try {
        const { data: sessionData } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getSession().catch(()=>({
                data: null
            }));
        const accessToken = sessionData?.session?.access_token;
        if (accessToken && typeof fetch === 'function') {
            try {
                const response = await fetch('/api/admin-broadcast-push', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${accessToken}`
                    },
                    body: JSON.stringify({
                        action: 'list'
                    })
                });
                const payload = await response.json().catch(()=>({}));
                if (response.ok && Array.isArray(payload.broadcasts)) {
                    return payload.broadcasts;
                }
                // Erreur serveur explicite (ex. table absente ou config manquante)
                if (response.status >= 500 && payload?.error) {
                    if (throwOnError) {
                        throw new Error(payload.error);
                    }
                    return [];
                }
            } catch (apiErr) {
                // En dev local sans serveur /api/* (ex: vite seul), on poursuit sur le repli Supabase direct
                if (throwOnError && apiErr?.message && !/fetch|network|json/i.test(apiErr.message)) {
                    throw apiErr;
                }
            }
        }
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('push_broadcasts').select('*').order('created_at', {
            ascending: false
        }).limit(30);
        if (error) {
            console.warn('[AdminService] push_broadcasts non disponible ou non migré:', error.message);
            if (throwOnError) {
                throw new Error(error.message || 'Impossible de lire la table push_broadcasts.');
            }
            return [];
        }
        return data || [];
    } catch (err) {
        if (throwOnError) throw err;
        return [];
    }
}
async function fetchPushSubscribersCount() {
    let globalCount = 0;
    let sellersCount = 0;
    let buyersCount = 0;
    try {
        const { data: globalSubs, error: globalErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('push_subscriptions').select('role, endpoint');
        if (!globalErr && Array.isArray(globalSubs)) {
            globalCount = globalSubs.length;
            sellersCount = globalSubs.filter((s)=>s.role === 'vendeur').length;
            buyersCount = globalSubs.filter((s)=>s.role === 'acheteur' || s.role === 'visitor').length;
        }
    } catch  {
    // Table push_subscriptions non migrée encore
    }
    // Compléter avec seller_push_subscriptions pour rétrocompatibilité
    try {
        const { count, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('seller_push_subscriptions').select('id', {
            count: 'exact',
            head: true
        });
        if (!error && typeof count === 'number' && count > 0) {
            if (globalCount === 0) {
                globalCount = count;
                sellersCount = count;
            } else {
                sellersCount = Math.max(sellersCount, count);
                globalCount = Math.max(globalCount, sellersCount + buyersCount);
            }
        }
    } catch  {
    // Table seller_push_subscriptions non accessible
    }
    return {
        total: globalCount,
        sellers: sellersCount,
        buyers: buyersCount
    };
}
/**
 * Récupère le classement officiel des vendeurs depuis l'autorité SuperAdmin.
 * Tente d'abord la RPC SECURITY DEFINER serveur 'get_superadmin_seller_ranking'.
 * En cas d'indisponibilité, utilise le calcul SuperAdmin local direct (activeSellers + sellerStatsMap).
 * @returns {Promise<Array>}
 */ /**
 * Calcule une carte d'avis publics (moyenne & nombre d'avis) par seller_id.
 * @returns {Promise<Map<string, { avgRating: number, reviewCount: number }>>}
 */ async function fetchSellerReviewsSummaryMap() {
    const map = new Map();
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('reviews').select('seller_id, rating');
        if (error || !Array.isArray(data)) return map;
        const agg = new Map();
        data.forEach((r)=>{
            if (!r?.seller_id) return;
            const prev = agg.get(r.seller_id) || {
                sum: 0,
                count: 0
            };
            prev.sum += Number(r.rating) || 0;
            prev.count += 1;
            agg.set(r.seller_id, prev);
        });
        agg.forEach((v, k)=>{
            map.set(k, {
                avgRating: v.count > 0 ? Number((v.sum / v.count).toFixed(1)) : 0,
                reviewCount: v.count
            });
        });
    } catch  {}
    return map;
}
/**
 * Construit le palier de classement à partir du score en points.
 * @param {number} pts
 */ function resolveLeaderboardTier(pts = 0) {
    if (pts >= 300) {
        return {
            id: 'diamant',
            name: 'Diamant',
            icon: '💎',
            color: '#06b6d4',
            badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-300'
        };
    }
    if (pts >= 150) {
        return {
            id: 'or',
            name: 'Or',
            icon: '🥇',
            color: '#f59e0b',
            badgeClass: 'bg-amber-50 text-amber-800 border-amber-300'
        };
    }
    if (pts >= 50) {
        return {
            id: 'argent',
            name: 'Argent',
            icon: '🥈',
            color: '#64748b',
            badgeClass: 'bg-slate-100 text-slate-800 border-slate-300'
        };
    }
    return {
        id: 'bronze',
        name: 'Bronze',
        icon: '🥉',
        color: '#c2410c',
        badgeClass: 'bg-orange-50 text-orange-900 border-orange-300'
    };
}
async function fetchSuperAdminLeaderboard() {
    const reviewsMapPromise = fetchSellerReviewsSummaryMap();
    try {
        // 1. Appel de la RPC d'autorité SuperAdmin
        const [{ data, error }, reviewsMap] = await Promise.all([
            __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('get_superadmin_seller_ranking'),
            reviewsMapPromise
        ]);
        if (!error && Array.isArray(data) && data.length > 0) {
            return data.map((s, idx)=>{
                const rev = reviewsMap.get(s.id) || {
                    avgRating: 0,
                    reviewCount: 0
                };
                return {
                    id: s.id,
                    rank: Number(s.rank) || idx + 1,
                    shopName: s.shop_name || `Boutique ${s.prenom || 'Marchand'}`,
                    shop_name: s.shop_name,
                    prenom: s.prenom,
                    nom: s.nom,
                    avatar_url: s.avatar_url,
                    logo_url: s.logo_url || s.avatar_url || null,
                    pavillon: s.pavillon,
                    chambre: s.chambre,
                    is_open: s.is_open !== false,
                    role: s.role,
                    subscription_plan: s.subscription_plan,
                    deliveredCount: Number(s.delivered_count) || 0,
                    cancelledBySellerCount: Number(s.cancelled_by_seller_count) || 0,
                    activeProducts: Number(s.active_products_count) || 0,
                    avgRating: rev.avgRating,
                    reviewCount: rev.reviewCount,
                    reviewsCount: rev.reviewCount,
                    points: Number(s.points) || 0,
                    tier: {
                        id: s.tier_id || 'bronze',
                        name: s.tier_name || 'Bronze',
                        icon: s.tier_icon || '🥉',
                        color: s.tier_color || '#c2410c',
                        badgeClass: s.tier_id === 'diamant' ? 'bg-cyan-50 text-cyan-800 border-cyan-300' : s.tier_id === 'or' ? 'bg-amber-50 text-amber-800 border-amber-300' : s.tier_id === 'argent' ? 'bg-slate-100 text-slate-800 border-slate-300' : 'bg-orange-50 text-orange-900 border-orange-300'
                    }
                };
            });
        }
    } catch (rpcErr) {
        console.warn('[AdminService] RPC get_superadmin_seller_ranking non disponible, repli local:', rpcErr);
    }
    // 2. Repli résilient : Calcul via la supervision SuperAdmin + RPC stats publiques si RLS restreint les commandes
    try {
        const [sellers, orders, productsRes, rpcStatsRes, reviewsMap] = await Promise.all([
            fetchActiveSellers().catch(()=>[]),
            fetchAllOrdersAdmin().catch(()=>[]),
            __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('products').select('seller_id, is_active, stock').then((r)=>r.data || []).catch(()=>[]),
            __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('get_seller_stats').then((r)=>!r.error && Array.isArray(r.data) ? r.data : []).catch(()=>[]),
            reviewsMapPromise
        ]);
        const statsMap = buildAllSellersStatsMap(orders);
        const rpcMap = new Map();
        (rpcStatsRes || []).forEach((st)=>{
            if (st?.seller_id) {
                rpcMap.set(st.seller_id, {
                    deliveredCount: Number(st.delivered_orders_count) || 0,
                    cancelledBySellerCount: Number(st.cancelled_by_seller_count) || 0,
                    activeProducts: Number(st.active_products_count) || 0
                });
            }
        });
        const productCountMap = new Map();
        (productsRes || []).forEach((p)=>{
            if (p?.seller_id && p.is_active !== false && p.stock !== 0) {
                productCountMap.set(p.seller_id, (productCountMap.get(p.seller_id) || 0) + 1);
            }
        });
        const activeSellersList = (sellers || []).filter((s)=>(s.role === 'vendeur' || s.role === 'superadmin') && !s.is_suspended);
        const rankedList = activeSellersList.map((s)=>{
            const stat = statsMap[s.id];
            const rpcSt = rpcMap.get(s.id);
            const delivered = stat ? stat.deliveredCount || 0 : rpcSt?.deliveredCount || 0;
            const cancelledBySeller = stat ? stat.cancelledBySellerCount || 0 : rpcSt?.cancelledBySellerCount || 0;
            const activeProducts = productCountMap.get(s.id) ?? (rpcSt?.activeProducts || 0);
            const rev = reviewsMap.get(s.id) || {
                avgRating: 0,
                reviewCount: 0
            };
            const hasCompleteProfile = Boolean(s.shop_name && (s.telephone || s.phone) && s.pavillon && s.chambre);
            const profileBonus = hasCompleteProfile ? 5 : 0;
            const shopBonus = s.is_open !== false && activeProducts > 0 ? 5 : 0;
            const pts = Math.max(0, delivered * 10 - cancelledBySeller * 5 + profileBonus + shopBonus);
            const tier = resolveLeaderboardTier(pts);
            return {
                id: s.id,
                shopName: s.shop_name || `Boutique ${s.prenom || 'Marchand'}`,
                shop_name: s.shop_name,
                prenom: s.prenom,
                nom: s.nom,
                avatar_url: s.avatar_url,
                logo_url: s.logo_url || s.avatar_url || null,
                pavillon: s.pavillon,
                chambre: s.chambre,
                is_open: s.is_open !== false,
                role: s.role,
                subscription_plan: s.subscription_plan,
                deliveredCount: delivered,
                cancelledBySellerCount: cancelledBySeller,
                activeProducts,
                avgRating: rev.avgRating,
                reviewCount: rev.reviewCount,
                reviewsCount: rev.reviewCount,
                points: pts,
                tier
            };
        });
        rankedList.sort((a, b)=>{
            if (b.points !== a.points) return b.points - a.points;
            if (b.deliveredCount !== a.deliveredCount) return b.deliveredCount - a.deliveredCount;
            return b.activeProducts - a.activeProducts;
        });
        return rankedList.map((s, index)=>({
                ...s,
                rank: index + 1
            }));
    } catch (fallbackErr) {
        console.error('[AdminService] Échec complet calcul leaderboard SuperAdmin:', fallbackErr);
        return [];
    }
}
async function adminCreateAccount(payload = {}) {
    if (!payload || typeof payload !== 'object') {
        throw new Error('Données de création de compte invalides.');
    }
    if (payload.role === 'superadmin') {
        throw new Error("Action interdite : la nomination au rôle SuperAdmin s'effectue exclusivement depuis le SQL Editor.");
    }
    const { data: sessionData } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token) {
        throw new Error('Session SuperAdmin expirée. Veuillez vous reconnecter.');
    }
    const response = await fetch('/api/admin-create-account', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
    });
    let result = null;
    try {
        result = await response.json();
    } catch  {
        result = null;
    }
    if (!response.ok || !result?.success) {
        throw new Error(result?.error || 'Impossible de créer le compte utilisateur.');
    }
    return result;
}
async function fetchAdminDailyVisits(days = 7) {
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('admin_get_daily_visits', {
            p_days: days
        });
        if (error || !data) {
            return {
                today_visits: 0,
                today_unique: 0,
                yesterday_visits: 0,
                last_7_days_visits: 0,
                history: []
            };
        }
        return {
            today_visits: Number(data.today_visits || 0),
            today_unique: Number(data.today_unique || 0),
            yesterday_visits: Number(data.yesterday_visits || 0),
            last_7_days_visits: Number(data.last_7_days_visits || 0),
            history: Array.isArray(data.history) ? data.history : []
        };
    } catch  {
        return {
            today_visits: 0,
            today_unique: 0,
            yesterday_visits: 0,
            last_7_days_visits: 0,
            history: []
        };
    }
}
const __TURBOPACK__default__export__ = {
    ensureAdminSellerProfile,
    verifyAdminRole,
    loginAdmin,
    fetchGlobalMetrics,
    fetchPendingSellers,
    fetchActiveSellers,
    fetchAllProductsAdmin,
    fetchAllOrdersAdmin,
    fetchAllProfilesAdmin,
    approveSeller,
    rejectSeller,
    suspendSeller,
    revokeSeller,
    deleteSellerAccount,
    deleteProductAdmin,
    fetchDeliveryLocations,
    addDeliveryLocation,
    toggleDeliveryLocation,
    deleteDeliveryLocation,
    updateOrderStatusAdmin,
    updateUserRoleAdmin,
    grantSellerTrialExtension,
    manuallyActivateSubscription,
    adminResetSellerPassword,
    adminCreateAccount,
    fetchAdminDailyVisits,
    fetchPendingSubscriptionPayments,
    approveSubscriptionPayment,
    rejectSubscriptionPayment,
    DEFAULT_DELIVERY_LOCATIONS,
    fetchCarouselSlides,
    addCarouselSlide,
    updateCarouselSlide,
    toggleCarouselSlide,
    deleteCarouselSlide,
    fetchPartners,
    addPartner,
    updatePartner,
    togglePartner,
    deletePartner,
    uploadAdminMedia,
    broadcastPushNotification,
    recordPushBroadcastDirectly,
    fetchPushBroadcasts,
    fetchPushSubscribersCount,
    computeSellerOrderStats,
    buildAllSellersStatsMap,
    fetchSuperAdminLeaderboard
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/services/ambassador-service.js [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "adminGetAmbassadorsReport",
    ()=>adminGetAmbassadorsReport,
    "adminRemoveAmbassador",
    ()=>adminRemoveAmbassador,
    "adminReviewAmbassador",
    ()=>adminReviewAmbassador,
    "adminToggleAmbassadorPayout",
    ()=>adminToggleAmbassadorPayout,
    "computeAmbassadorReward",
    ()=>computeAmbassadorReward,
    "fetchMyAmbassadorStats",
    ()=>fetchMyAmbassadorStats,
    "formatAmbassadorsWhatsAppSummary",
    ()=>formatAmbassadorsWhatsAppSummary,
    "getCurrentPeriodMonth",
    ()=>getCurrentPeriodMonth,
    "normalizeAmbassadorCode",
    ()=>normalizeAmbassadorCode,
    "requestAmbassadorStatus",
    ()=>requestAmbassadorStatus,
    "validateAmbassadorCode",
    ()=>validateAmbassadorCode
]);
/**
 * Service de gestion du module Ambassadeurs Campus Market.
 * Centralise les appels RPC Supabase, la normalisation de code,
 * le calcul des points Sargal / bonus et le formatage WhatsApp.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/supabase.js [app-client] (ecmascript)");
;
function normalizeAmbassadorCode(code = '') {
    return String(code || '').trim().toUpperCase();
}
function getCurrentPeriodMonth(date = new Date()) {
    try {
        const parts = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Africa/Dakar',
            year: 'numeric',
            month: '2-digit'
        }).formatToParts(date);
        const year = parts.find((p)=>p.type === 'year')?.value;
        const month = parts.find((p)=>p.type === 'month')?.value;
        if (year && month) return `${year}-${month}`;
    } catch  {}
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
}
function computeAmbassadorReward({ activeBuyersCount = 0, paidSellersCount = 0, upgradedFromActiveBuyerCount = 0 } = {}) {
    const activeBuyers = Math.max(0, Number(activeBuyersCount) || 0);
    const paidSellers = Math.max(0, Number(paidSellersCount) || 0);
    const alreadyActiveUpgraded = Math.min(paidSellers, Math.max(0, Number(upgradedFromActiveBuyerCount) || 0));
    const pointsSargal = Math.max(0, activeBuyers * 10 + paidSellers * 30 - alreadyActiveUpgraded * 10);
    let bonusLabel = null;
    if (paidSellers >= 6) {
        bonusLabel = '1 mois Business offert';
    } else if (paidSellers >= 3) {
        bonusLabel = '1 mois Pro offert';
    }
    return {
        pointsSargal,
        bonusLabel
    };
}
function formatAmbassadorsWhatsAppSummary({ periodMonth, ambassadors = [] } = {}) {
    const header = `🏆 *Classement Ambassadeurs Campus Market — ${periodMonth || getCurrentPeriodMonth()}*\n`;
    if (!Array.isArray(ambassadors) || ambassadors.length === 0) {
        return `${header}\nAucun ambassadeur approuvé pour cette période.`;
    }
    const medals = [
        '🥇',
        '🥈',
        '🥉'
    ];
    const lines = ambassadors.map((amb, idx)=>{
        const rankBadge = medals[idx] || `#${idx + 1}`;
        const fullName = `${amb.prenom || ''} ${amb.nom || ''}`.trim() || 'Ambassadeur';
        const code = amb.ambassador_code || '—';
        const points = Number(amb.points_sargal ?? amb.pointsSargal ?? 0);
        const bonus = amb.bonus_label || amb.bonusLabel;
        const bonusPart = bonus ? ` | 🎁 ${bonus}` : '';
        return `${rankBadge} *${fullName}* (${code}) — *${points} pts Sargal*${bonusPart}`;
    });
    return `${header}\n${lines.join('\n')}`;
}
async function requestAmbassadorStatus() {
    const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('request_ambassador_status');
    if (error) {
        throw new Error(error.message || 'Impossible d’envoyer votre demande ambassadeur.');
    }
    return data;
}
async function validateAmbassadorCode({ code, email = '', phone = '' } = {}) {
    const cleanCode = normalizeAmbassadorCode(code);
    if (!cleanCode) {
        return {
            valid: true,
            code: null
        };
    }
    const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('validate_ambassador_code', {
        p_code: cleanCode,
        p_email: String(email || '').trim().toLowerCase(),
        p_phone: String(phone || '').trim()
    });
    if (error) {
        throw new Error(error.message || 'Erreur lors de la vérification du code ambassadeur.');
    }
    return data || {
        valid: false,
        message: 'Code ambassadeur invalide.'
    };
}
async function adminGetAmbassadorsReport(periodMonth = getCurrentPeriodMonth()) {
    const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('admin_get_ambassadors_report', {
        p_period_month: periodMonth || getCurrentPeriodMonth()
    });
    if (error) {
        throw new Error(error.message || 'Erreur lors du chargement du suivi ambassadeurs.');
    }
    return {
        period_month: data?.period_month || periodMonth,
        pending_requests: Array.isArray(data?.pending_requests) ? data.pending_requests : [],
        rejected_requests: Array.isArray(data?.rejected_requests) ? data.rejected_requests : [],
        ambassadors: Array.isArray(data?.ambassadors) ? data.ambassadors : []
    };
}
async function adminReviewAmbassador(userId, decision) {
    const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('admin_review_ambassador', {
        p_user_id: userId,
        p_decision: decision
    });
    if (error) {
        throw new Error(error.message || 'Erreur lors du traitement de la demande ambassadeur.');
    }
    return data;
}
async function adminToggleAmbassadorPayout(ambassadorId, periodMonth, isPaid) {
    const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('admin_toggle_ambassador_payout', {
        p_ambassador_id: ambassadorId,
        p_period_month: periodMonth,
        p_is_paid: Boolean(isPaid)
    });
    if (error) {
        throw new Error(error.message || 'Erreur lors de la mise à jour du versement.');
    }
    return data;
}
async function fetchMyAmbassadorStats(periodMonth = getCurrentPeriodMonth()) {
    const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('get_my_ambassador_stats', {
        p_period_month: periodMonth || getCurrentPeriodMonth()
    });
    if (error) {
        throw new Error(error.message || 'Impossible de charger vos statistiques ambassadeur.');
    }
    return data || null;
}
async function adminRemoveAmbassador(userId) {
    const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('admin_remove_ambassador', {
        p_user_id: userId
    });
    if (error) {
        throw new Error(error.message || 'Impossible de supprimer cet ambassadeur.');
    }
    return data;
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/services/buyer-service.js [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "LOCAL_BUYER_KEY",
    ()=>LOCAL_BUYER_KEY,
    "LOCAL_USER_CACHE_KEY",
    ()=>LOCAL_USER_CACHE_KEY,
    "getCurrentUserSession",
    ()=>getCurrentUserSession,
    "loginBuyer",
    ()=>loginBuyer,
    "logoutBuyer",
    ()=>logoutBuyer,
    "registerBuyer",
    ()=>registerBuyer,
    "requestBuyerPasswordReset",
    ()=>requestBuyerPasswordReset,
    "resendBuyerOtp",
    ()=>resendBuyerOtp,
    "updateBuyerProfile",
    ()=>updateBuyerProfile,
    "upgradeBuyerToSeller",
    ()=>upgradeBuyerToSeller,
    "verifyBuyerOtp",
    ()=>verifyBuyerOtp
]);
/**
 * Service d'authentification et de profil pour les étudiants acheteurs (Campus Market).
 * Garantit que chaque commande est passée par un étudiant authentifié avec son email
 * institutionnel (@univ-thies.sn), tout en restant compatible avec les comptes vendeurs/superadmins.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/supabase.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$security$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/utils/security.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$support$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/config/support.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/config/subscription.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$ambassador$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/ambassador-service.js [app-client] (ecmascript)");
;
;
;
;
;
const LOCAL_USER_CACHE_KEY = 'campus_market_cached_user';
const LOCAL_BUYER_KEY = 'campus_market_last_buyer';
/**
 * Enregistre les coordonnées de l'acheteur dans le cache local pour pré-remplir le checkout.
 * @param {Object} profile
 */ function syncBuyerLocalPrefs(profile) {
    if (!profile || typeof localStorage === 'undefined') return;
    try {
        localStorage.setItem(LOCAL_USER_CACHE_KEY, JSON.stringify(profile));
        const buyerPrefs = {
            prenom: profile.prenom || '',
            nom: profile.nom || '',
            telephone: profile.telephone || '',
            pavillon: profile.pavillon || '',
            chambre: profile.chambre || ''
        };
        localStorage.setItem(LOCAL_BUYER_KEY, JSON.stringify(buyerPrefs));
    } catch  {}
}
async function registerBuyer({ email, password, prenom, nom, telephone, pavillon = '', chambre = '', referredByCode = '' }) {
    if (!email || !password || !prenom || !nom || !telephone) {
        throw new Error('Veuillez renseigner tous les champs obligatoires.');
    }
    if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$security$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isUniversityEmail"])(email)) {
        throw new Error("L'adresse email doit obligatoirement se terminer par @univ-thies.sn");
    }
    if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$security$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isValidSenegalPhone"])(telephone)) {
        throw new Error('Numéro de téléphone invalide. Renseignez un numéro sénégalais à 9 chiffres (ex: 77 123 45 67).');
    }
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$security$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["assertStrongPassword"])(password);
    const cleanEmail = email.trim().toLowerCase();
    const cleanPrenom = prenom.trim();
    const cleanNom = nom.trim();
    const cleanPhone = telephone.trim();
    const cleanPavillon = pavillon && String(pavillon).trim() || '';
    const cleanChambre = chambre && String(chambre).trim() || '';
    const cleanRefCode = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$ambassador$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["normalizeAmbassadorCode"])(referredByCode);
    if (cleanRefCode) {
        const check = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$ambassador$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["validateAmbassadorCode"])({
            code: cleanRefCode,
            email: cleanEmail,
            phone: cleanPhone
        });
        if (!check?.valid) {
            throw new Error(check?.message || 'Code ambassadeur invalide. Laissez le champ vide ou corrigez le code.');
        }
    }
    const { error: otpError } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signInWithOtp({
        email: cleanEmail,
        options: {
            shouldCreateUser: true,
            data: {
                prenom: cleanPrenom,
                nom: cleanNom,
                telephone: cleanPhone,
                pavillon: cleanPavillon,
                chambre: cleanChambre,
                role: 'acheteur',
                ...cleanRefCode ? {
                    referred_by_code: cleanRefCode
                } : {}
            }
        }
    });
    if (otpError) {
        if (otpError.message && (otpError.message.includes('rate limit') || otpError.code === 'over_email_send_rate_limit')) {
            throw new Error(`Trop de demandes récentes. Veuillez patienter 60 secondes avant de redemander un code, ou contacter l'assistance au ${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$support$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUPPORT_CONFIG"].phoneDisplay}.`);
        }
        throw new Error(otpError.message || "Erreur lors de l'envoi du code de confirmation.");
    }
    return {
        email: cleanEmail,
        status: 'otp_sent'
    };
}
async function verifyBuyerOtp({ email, token, password = null, registrationData = null }) {
    if (!email || !token) {
        throw new Error('Email et code de confirmation requis.');
    }
    const cleanEmail = email.trim().toLowerCase();
    const cleanToken = token.trim().replace(/\s+/g, '');
    if (cleanToken.length !== 6 || !/^\d{6}$/.test(cleanToken)) {
        throw new Error('Le code de confirmation doit comporter exactement 6 chiffres.');
    }
    let authUser = null;
    let authSession = null;
    const { data: verifyData, error: verifyError } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: 'email'
    });
    if (!verifyError && verifyData?.user) {
        authUser = verifyData.user;
        authSession = verifyData.session;
    } else {
        const { data: retryData, error: retryError } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.verifyOtp({
            email: cleanEmail,
            token: cleanToken,
            type: 'signup'
        });
        if (!retryError && retryData?.user) {
            authUser = retryData.user;
            authSession = retryData.session;
        } else {
            const errMsg = verifyError && verifyError.message || retryError && retryError.message || '';
            if (errMsg.toLowerCase().includes('expired')) {
                throw new Error("Ce code de confirmation a expiré. Veuillez cliquer sur 'Renvoyer un nouveau code'.");
            }
            throw new Error('Code de confirmation incorrect. Veuillez vérifier les 6 chiffres reçus par email.');
        }
    }
    if (!authUser) {
        throw new Error("Échec de confirmation de l'adresse email.");
    }
    if (password) {
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$security$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["assertStrongPassword"])(password);
        try {
            await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.updateUser({
                password
            });
        } catch (pwdErr) {
            console.warn('[BuyerService] Définition du mot de passe:', pwdErr?.message || pwdErr);
        }
    }
    // Préserver un éventuel rôle vendeur/superadmin existant
    let existingProfile = null;
    try {
        const { data } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('*').eq('id', authUser.id).maybeSingle();
        existingProfile = data;
    } catch  {}
    const preservedRole = existingProfile?.role === 'superadmin' || existingProfile?.role === 'vendeur' || existingProfile?.role === 'amicale' ? existingProfile.role : 'acheteur';
    const userMeta = authUser.user_metadata || {};
    const profilePayload = {
        id: authUser.id,
        prenom: registrationData?.prenom || existingProfile?.prenom || userMeta.prenom || 'Étudiant',
        nom: registrationData?.nom || existingProfile?.nom || userMeta.nom || 'UIDT',
        telephone: registrationData?.telephone || existingProfile?.telephone || userMeta.telephone || '',
        email: cleanEmail,
        pavillon: registrationData?.pavillon || existingProfile?.pavillon || userMeta.pavillon || '',
        chambre: registrationData?.chambre || existingProfile?.chambre || userMeta.chambre || '',
        role: preservedRole
    };
    let updatedProfile = null;
    try {
        const { data: profData, error: profErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').upsert(profilePayload, {
            onConflict: 'id'
        }).select().single();
        if (!profErr && profData) {
            updatedProfile = profData;
        } else {
            const basePayload = {
                id: authUser.id,
                prenom: profilePayload.prenom,
                nom: profilePayload.nom,
                telephone: profilePayload.telephone,
                email: cleanEmail,
                role: preservedRole
            };
            const { data: fallbackData } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').upsert(basePayload, {
                onConflict: 'id'
            }).select().single();
            updatedProfile = fallbackData || profilePayload;
        }
    } catch  {
        updatedProfile = existingProfile || profilePayload;
    }
    syncBuyerLocalPrefs(updatedProfile);
    return {
        user: authUser,
        profile: updatedProfile,
        session: authSession
    };
}
async function resendBuyerOtp(email) {
    if (!email) throw new Error('Adresse email requise.');
    const cleanEmail = email.trim().toLowerCase();
    const { error: otpError } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signInWithOtp({
        email: cleanEmail,
        options: {
            shouldCreateUser: true
        }
    });
    if (otpError) {
        if (otpError.message && (otpError.message.includes('rate limit') || otpError.code === 'over_email_send_rate_limit')) {
            throw new Error('Trop de demandes récentes. Veuillez patienter 60 secondes avant de demander un nouveau code.');
        }
        throw new Error(otpError.message || "Impossible de renvoyer le code pour le moment.");
    }
    return true;
}
async function loginBuyer({ email, password }) {
    if (!email || !password) {
        throw new Error('Veuillez saisir votre email et votre mot de passe.');
    }
    const cleanEmail = email.trim().toLowerCase();
    if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$security$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isUniversityEmail"])(cleanEmail)) {
        throw new Error("Utilisez votre adresse email institutionnelle (@univ-thies.sn).");
    }
    const { data: authData, error: authError } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signInWithPassword({
        email: cleanEmail,
        password
    });
    if (authError) {
        if (authError.message && authError.message.toLowerCase().includes('email not confirmed')) {
            try {
                await resendBuyerOtp(cleanEmail);
            } catch  {}
            return {
                status: 'needs_confirmation',
                email: cleanEmail
            };
        }
        throw new Error('Identifiants incorrects ou compte inexistant.');
    }
    const user = authData.user;
    let profile = null;
    try {
        const { data } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('*').eq('id', user.id).maybeSingle();
        profile = data;
    } catch  {}
    if (!profile) {
        const meta = user.user_metadata || {};
        profile = {
            id: user.id,
            prenom: meta.prenom || 'Étudiant',
            nom: meta.nom || 'UIDT',
            telephone: meta.telephone || '',
            email: user.email || cleanEmail,
            pavillon: meta.pavillon || '',
            chambre: meta.chambre || '',
            role: meta.role === 'vendeur_pending' ? 'vendeur_pending' : 'acheteur'
        };
    }
    if (profile.role === 'vendeur_desactive' || profile.role === 'amicale_suspendue' || profile.role === 'suspendu' || profile.is_suspended === true) {
        await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signOut({
            scope: 'local'
        }).catch(()=>{});
        throw new Error(`Ce compte est suspendu. Veuillez contacter le support au ${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$support$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUPPORT_CONFIG"].phoneDisplay}.`);
    }
    syncBuyerLocalPrefs(profile);
    return {
        status: 'authenticated',
        user,
        profile
    };
}
async function requestBuyerPasswordReset(email) {
    if (!email || !(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$security$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isUniversityEmail"])(email)) {
        throw new Error("Veuillez saisir votre adresse email institutionnelle (@univ-thies.sn).");
    }
    const cleanEmail = email.trim().toLowerCase();
    const { error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: ("TURBOPACK compile-time truthy", 1) ? window.location.origin : "TURBOPACK unreachable"
    });
    if (error) {
        throw new Error(error.message || "Impossible d'envoyer l'email de réinitialisation.");
    }
    return true;
}
async function getCurrentUserSession() {
    try {
        let { data: { session } } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getSession();
        if (!session?.user && session?.refresh_token) {
            try {
                const { data: refreshData, error: refreshErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.refreshSession();
                if (refreshData?.session?.user) {
                    session = refreshData.session;
                } else if (refreshErr) {
                    await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signOut({
                        scope: 'local'
                    }).catch(()=>{});
                    if (typeof localStorage !== 'undefined') {
                        try {
                            localStorage.removeItem(LOCAL_USER_CACHE_KEY);
                        } catch  {}
                    }
                    return null;
                }
            } catch  {
                return null;
            }
        }
        if (!session?.user) return null;
        let profile = null;
        try {
            const { data } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('*').eq('id', session.user.id).maybeSingle();
            profile = data;
        } catch  {}
        if (!profile && typeof localStorage !== 'undefined') {
            try {
                const raw = localStorage.getItem(LOCAL_USER_CACHE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && parsed.id === session.user.id) {
                        profile = parsed;
                    }
                }
            } catch  {}
        }
        if (!profile) {
            const meta = session.user.user_metadata || {};
            profile = {
                id: session.user.id,
                prenom: meta.prenom || 'Étudiant',
                nom: meta.nom || 'UIDT',
                telephone: meta.telephone || '',
                email: session.user.email || '',
                pavillon: meta.pavillon || '',
                chambre: meta.chambre || '',
                role: meta.role || 'acheteur'
            };
        }
        syncBuyerLocalPrefs(profile);
        return {
            user: session.user,
            profile
        };
    } catch  {
        return null;
    }
}
async function updateBuyerProfile({ prenom, nom, pavillon = '', chambre = '' }) {
    const cleanPrenom = (prenom || '').trim();
    const cleanNom = (nom || '').trim();
    const cleanPavillon = (pavillon || '').trim();
    const cleanChambre = (chambre || '').trim();
    if (!cleanPrenom || !cleanNom) {
        throw new Error('Le prénom et le nom sont obligatoires.');
    }
    const { data: authData, error: authErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getUser();
    const userId = authData?.user?.id;
    if (authErr || !userId) {
        throw new Error('Session expirée. Veuillez vous reconnecter.');
    }
    const { data: updated, error: updateErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
        prenom: cleanPrenom,
        nom: cleanNom,
        pavillon: cleanPavillon,
        chambre: cleanChambre
    }).eq('id', userId).select().single();
    if (updateErr) {
        throw new Error(updateErr.message || 'Impossible de mettre à jour votre profil.');
    }
    syncBuyerLocalPrefs(updated);
    return updated;
}
async function upgradeBuyerToSeller({ shopName, category = 'autres', plan = 'decouverte', pavillon = '', chambre = '' }) {
    const cleanShopName = (shopName || '').trim();
    if (!cleanShopName || cleanShopName.length < 2) {
        throw new Error('Veuillez saisir un nom de boutique valide (min. 2 caractères).');
    }
    const { data: authData, error: authErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getUser();
    const user = authData?.user;
    if (authErr || !user?.id) {
        throw new Error('Veuillez vous connecter avec votre compte @univ-thies.sn.');
    }
    const { data: existingProfile } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (existingProfile?.role === 'vendeur_desactive' || existingProfile?.role === 'amicale_suspendue' || existingProfile?.role === 'suspendu' || existingProfile?.is_suspended === true) {
        throw new Error(`Ce compte est suspendu. Contactez le support au ${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$support$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUPPORT_CONFIG"].phoneDisplay}.`);
    }
    if (existingProfile?.role === 'amicale') {
        throw new Error('Ce compte est dédié à une amicale étudiante et ne peut pas devenir vendeur.');
    }
    const validPlan = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"][plan] ? plan : 'decouverte';
    const maxProducts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getMaxProductsForPlan"])(validPlan);
    const nextRole = existingProfile?.role === 'superadmin' ? 'superadmin' : 'vendeur';
    const updatePayload = {
        shop_name: cleanShopName,
        shop_category: category || 'autres',
        subscription_plan: validPlan,
        max_products: maxProducts,
        subscription_status: validPlan === 'decouverte' ? 'decouverte' : 'active',
        role: nextRole,
        is_open: true,
        updated_at: new Date().toISOString()
    };
    if (pavillon && pavillon.trim()) updatePayload.pavillon = pavillon.trim();
    if (chambre && chambre.trim()) updatePayload.chambre = chambre.trim();
    const { data: updated, error: updateErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update(updatePayload).eq('id', user.id).select().single();
    if (updateErr) {
        throw new Error(updateErr.message || "Impossible d'activer votre boutique pour le moment.");
    }
    syncBuyerLocalPrefs(updated);
    if (typeof localStorage !== 'undefined') {
        try {
            localStorage.setItem('campus_market_cached_seller', JSON.stringify(updated));
        } catch  {}
    }
    return updated;
}
async function logoutBuyer() {
    try {
        await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signOut();
    } catch  {}
    if (typeof localStorage !== 'undefined') {
        try {
            localStorage.removeItem(LOCAL_USER_CACHE_KEY);
            localStorage.removeItem('campus_market_cached_seller');
        } catch  {}
    }
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/services/cart-store.js [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "addToCart",
    ()=>addToCart,
    "cartStore",
    ()=>cartStore,
    "clearCart",
    ()=>clearCart,
    "default",
    ()=>__TURBOPACK__default__export__,
    "getCart",
    ()=>getCart,
    "getCartCount",
    ()=>getCartCount,
    "getCartTotal",
    ()=>getCartTotal,
    "removeFromCart",
    ()=>removeFromCart,
    "subscribeCart",
    ()=>subscribeCart,
    "updateQuantity",
    ()=>updateQuantity
]);
/**
 * Store de gestion du panier d'achats Campus Market.
 * Persiste l'état dans le LocalStorage (`campus_cart`) et notifie les abonnés en temps réel.
 */ const CART_STORAGE_KEY = 'campus_cart';
const MAX_ITEM_QUANTITY = 20;
class CartStore {
    constructor(){
        this.cart = this._loadCart();
        this.listeners = new Set();
    }
    /**
     * Charge le panier depuis le LocalStorage.
     * @private
     * @returns {Array}
     */ _loadCart() {
        if (typeof localStorage === 'undefined') return [];
        try {
            const raw = localStorage.getItem(CART_STORAGE_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch (error) {
            console.warn('[CartStore] Erreur de lecture du panier local:', error);
            return [];
        }
    }
    /**
     * Sauvegarde le panier dans le LocalStorage et notifie les écouteurs.
     * @private
     */ _persistAndNotify() {
        if (typeof localStorage !== 'undefined') {
            try {
                localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(this.cart));
            } catch (error) {
                console.error('[CartStore] Erreur de sauvegarde du panier local:', error);
            }
        }
        this._notify();
    }
    /**
     * Déclenche tous les callbacks d'abonnés.
     * @private
     */ _notify() {
        const cartState = this.getCart();
        const total = this.getCartTotal();
        const count = this.getCartCount();
        this.listeners.forEach((listener)=>{
            try {
                listener({
                    cart: cartState,
                    total,
                    count
                });
            } catch (err) {
                console.error('[CartStore] Erreur dans un abonné du panier:', err);
            }
        });
    }
    /**
     * S'abonne aux modifications du panier.
     * @param {Function} listener - Fonction appelée lors de tout changement: ({ cart, total, count }) => void
     * @returns {Function} Fonction de désabonnement (unsubscribe)
     */ subscribe(listener) {
        if (typeof listener === 'function') {
            this.listeners.add(listener);
            // Notification immédiate de l'état initial
            listener({
                cart: this.getCart(),
                total: this.getCartTotal(),
                count: this.getCartCount()
            });
        }
        return ()=>this.listeners.delete(listener);
    }
    /**
     * Retourne une copie de la liste actuelle des articles dans le panier.
     * @returns {Array}
     */ getCart() {
        return [
            ...this.cart
        ];
    }
    /**
     * Retourne le nombre total d'articles (somme des quantités).
     * @returns {number}
     */ getCartCount() {
        return this.cart.reduce((sum, item)=>sum + (item.quantity || 1), 0);
    }
    /**
     * Calcule le montant total du panier en FCFA.
     * @returns {number}
     */ getCartTotal() {
        return this.cart.reduce((sum, item)=>{
            const price = Number(item.price) || 0;
            const quantity = Number(item.quantity) || 1;
            return sum + price * quantity;
        }, 0);
    }
    /**
     * Ajoute un produit au panier ou incrémente sa quantité s'il est déjà présent.
     * @param {Object} product - Données du produit ({ id, title, price, seller_id, image_url, etc. })
     * @param {number} [quantity=1] - Quantité à ajouter
     * @returns {Array} Nouveau panier
     */ addToCart(product, quantity = 1) {
        if (!product || !product.id) {
            console.error('[CartStore] Produit invalide fourni à addToCart.');
            return this.getCart();
        }
        const qtyToAdd = Math.max(1, parseInt(quantity, 10) || 1);
        const existingIndex = this.cart.findIndex((item)=>item.id === product.id);
        if (existingIndex > -1) {
            const currentQty = this.cart[existingIndex].quantity || 1;
            this.cart[existingIndex].quantity = Math.min(MAX_ITEM_QUANTITY, currentQty + qtyToAdd);
        } else {
            this.cart.push({
                id: product.id,
                title: product.title,
                price: Number(product.price) || 0,
                seller_id: product.seller_id || product.seller?.id || product.sellerId || product.user_id || null,
                seller: product.seller || null,
                seller_name: product.seller ? `${product.seller.prenom} ${product.seller.nom}`.trim() : product.seller_name || null,
                seller_phone: product.seller?.telephone || product.seller_phone || null,
                seller_pavillon: product.seller?.pavillon || product.seller_pavillon || null,
                seller_chambre: null,
                seller_shop_name: product.seller?.shop_name || product.seller_shop_name || null,
                image_url: product.image_url || null,
                icon: product.icon || 'fa-box',
                color: product.color || '#1D4ED8',
                description: product.description || '',
                quantity: Math.min(MAX_ITEM_QUANTITY, qtyToAdd)
            });
        }
        this._persistAndNotify();
        return this.getCart();
    }
    /**
     * Met à jour la quantité d'un produit dans le panier.
     * Si la quantité est <= 0, l'article est retiré du panier.
     * @param {string} productId - ID du produit
     * @param {number} quantity - Nouvelle quantité
     * @returns {Array} Nouveau panier
     */ updateQuantity(productId, quantity) {
        const targetQty = parseInt(quantity, 10);
        if (isNaN(targetQty) || targetQty <= 0) {
            return this.removeFromCart(productId);
        }
        const item = this.cart.find((p)=>p.id === productId);
        if (item) {
            item.quantity = Math.min(MAX_ITEM_QUANTITY, targetQty);
            this._persistAndNotify();
        }
        return this.getCart();
    }
    /**
     * Supprime un article du panier par son ID.
     * @param {string} productId - ID du produit à retirer
     * @returns {Array} Nouveau panier
     */ removeFromCart(productId) {
        this.cart = this.cart.filter((item)=>item.id !== productId);
        this._persistAndNotify();
        return this.getCart();
    }
    /**
     * Vide intégralement le panier.
     */ clearCart() {
        this.cart = [];
        this._persistAndNotify();
    }
}
const cartStore = new CartStore();
const getCart = ()=>cartStore.getCart();
const getCartCount = ()=>cartStore.getCartCount();
const getCartTotal = ()=>cartStore.getCartTotal();
const addToCart = (product, quantity)=>cartStore.addToCart(product, quantity);
const updateQuantity = (productId, quantity)=>cartStore.updateQuantity(productId, quantity);
const removeFromCart = (productId)=>cartStore.removeFromCart(productId);
const clearCart = ()=>cartStore.clearCart();
const subscribeCart = (listener)=>cartStore.subscribe(listener);
const __TURBOPACK__default__export__ = cartStore;
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/services/catalog-service.js [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "CATEGORIES",
    ()=>CATEGORIES,
    "capExcessSellerProducts",
    ()=>capExcessSellerProducts,
    "clearProductsCache",
    ()=>clearProductsCache,
    "default",
    ()=>__TURBOPACK__default__export__,
    "fetchActiveProducts",
    ()=>fetchActiveProducts,
    "fetchAuthenticatedSellerContact",
    ()=>fetchAuthenticatedSellerContact,
    "fetchProductById",
    ()=>fetchProductById,
    "fetchSellerProducts",
    ()=>fetchSellerProducts,
    "fetchSellerProfile",
    ()=>fetchSellerProfile,
    "fetchTopShops",
    ()=>fetchTopShops,
    "getCategoryLabel",
    ()=>getCategoryLabel,
    "groupProductsByCategory",
    ()=>groupProductsByCategory,
    "interleaveProductsBySeller",
    ()=>interleaveProductsBySeller,
    "isProductUnavailable",
    ()=>isProductUnavailable,
    "searchProducts",
    ()=>searchProducts
]);
/**
 * Service de gestion du catalogue et recherche Campus Market.
 * Interagit avec Supabase et exploite la recherche floue (Levenshtein).
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/supabase.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$levenshtein$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/utils/levenshtein.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$admin$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/admin-service.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/config/subscription.js [app-client] (ecmascript)");
;
;
;
;
// Clés de persistance locale pour tolérance hors-ligne
const PRODUCTS_CACHE_KEY = 'campus_market_cached_products';
const TOPSHOPS_CACHE_KEY = 'campus_market_cached_top_shops';
// Cache mémoire
let memoryProductsCache = [];
let memoryTopShopsCache = [];
/**
 * Récupère les produits persistés en LocalStorage / Mémoire.
 * @returns {Array}
 */ function getLocalCachedProducts() {
    if (memoryProductsCache.length > 0) return memoryProductsCache;
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(PRODUCTS_CACHE_KEY);
            if (raw) {
                memoryProductsCache = JSON.parse(raw);
                return memoryProductsCache;
            }
        }
    } catch (err) {
        console.warn('[CatalogService] Erreur lecture cache local:', err);
    }
    return [];
}
const PUBLIC_SELLER_COLUMNS = 'id, prenom, nom, is_open, role, pavillon, shop_name, shop_category, subscription_plan, subscription_status, pack_actuel, subscription_expires_at, trial_started_at, trial_ends_at, created_at, avatar_url';
function stripSensitiveSellerFields(seller) {
    if (!seller || typeof seller !== 'object') return seller;
    const { telephone, phone, chambre, email, must_change_password, ...safeSeller } = seller;
    return safeSeller;
}
const MINIMAL_PUBLIC_SELLER_COLUMNS = 'id, prenom, nom, shop_name, pavillon, is_open, role, avatar_url';
async function fetchPublicSellersList({ sellerId = null, signal = null } = {}) {
    let viewQuery = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('public_seller_profiles').select(PUBLIC_SELLER_COLUMNS);
    if (sellerId) viewQuery = viewQuery.eq('id', sellerId);
    if (signal) viewQuery = viewQuery.abortSignal(signal);
    const viewRes = await viewQuery;
    if (!viewRes.error && Array.isArray(viewRes.data) && viewRes.data.length > 0) {
        return {
            data: viewRes.data.map(stripSensitiveSellerFields),
            error: null
        };
    }
    // Repli colonnes minimales si une colonne manque en base (code 42703)
    if (viewRes.error?.code === '42703') {
        let minQuery = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('public_seller_profiles').select(MINIMAL_PUBLIC_SELLER_COLUMNS);
        if (sellerId) minQuery = minQuery.eq('id', sellerId);
        if (signal) minQuery = minQuery.abortSignal(signal);
        const minRes = await minQuery;
        if (!minRes.error && Array.isArray(minRes.data) && minRes.data.length > 0) {
            return {
                data: minRes.data.map(stripSensitiveSellerFields),
                error: null
            };
        }
    }
    // Repli sécurisé via RPC SECURITY DEFINER (contourne les blocages RLS anon sur profiles)
    try {
        const rpcRes = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('get_public_sellers', {
            p_seller_id: sellerId || null
        });
        if (!rpcRes.error && Array.isArray(rpcRes.data) && rpcRes.data.length > 0) {
            return {
                data: rpcRes.data.map(stripSensitiveSellerFields),
                error: null
            };
        }
    } catch  {}
    // Repli rétrocompatible avant exécution de la migration SQL : sélection strictement sans PII
    let fbQuery = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select(PUBLIC_SELLER_COLUMNS).in('role', [
        'vendeur',
        'superadmin'
    ]);
    if (sellerId) fbQuery = fbQuery.eq('id', sellerId);
    if (signal) fbQuery = fbQuery.abortSignal(signal);
    const fbRes = await fbQuery;
    return {
        data: (fbRes.data || []).map(stripSensitiveSellerFields),
        error: fbRes.error || null
    };
}
async function fetchAuthenticatedSellerContact(sellerId) {
    if (!sellerId) return null;
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('get_seller_contact', {
            p_seller_id: sellerId
        });
        if (!error && Array.isArray(data) && data[0]) {
            return data[0];
        }
    } catch  {}
    return null;
}
/**
 * Sauvegarde les produits en LocalStorage et mémoire (sans données PII vendeur).
 * @param {Array} products
 */ function saveLocalCachedProducts(products) {
    if (!products || !Array.isArray(products) || products.length === 0) return;
    const sanitizedProducts = products.map((p)=>({
            ...p,
            seller: stripSensitiveSellerFields(p.seller)
        }));
    memoryProductsCache = sanitizedProducts;
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(sanitizedProducts));
        }
    } catch (err) {
        console.warn('[CatalogService] Erreur écriture cache local:', err);
    }
}
function clearProductsCache() {
    memoryProductsCache = [];
    memoryTopShopsCache = [];
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(PRODUCTS_CACHE_KEY);
            localStorage.removeItem(TOPSHOPS_CACHE_KEY);
        }
    } catch  {}
}
/**
 * Récupère les top shops depuis le cache local.
 * @returns {Array}
 */ function getLocalCachedTopShops() {
    if (memoryTopShopsCache.length > 0) return memoryTopShopsCache;
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(TOPSHOPS_CACHE_KEY);
            if (raw) {
                memoryTopShopsCache = JSON.parse(raw);
                return memoryTopShopsCache;
            }
        }
    } catch (err) {
        console.warn('[CatalogService] Erreur lecture cache top shops:', err);
    }
    return [];
}
/**
 * Sauvegarde les top shops en LocalStorage et mémoire.
 * @param {Array} shops
 */ function saveLocalCachedTopShops(shops) {
    if (!shops || !Array.isArray(shops) || shops.length === 0) return;
    memoryTopShopsCache = shops;
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(TOPSHOPS_CACHE_KEY, JSON.stringify(shops));
        }
    } catch (err) {
        console.warn('[CatalogService] Erreur écriture cache top shops:', err);
    }
}
const CATEGORIES = [
    {
        id: 'all',
        label: 'Toutes les offres',
        icon: 'fa-table-cells-large'
    },
    {
        id: 'plats-boissons',
        label: 'Plats & Boissons',
        icon: 'fa-utensils'
    },
    {
        id: 'vetements',
        label: 'Vêtements',
        icon: 'fa-shirt'
    },
    {
        id: 'bijoux-accessoires',
        label: 'Bijoux & Accessoires',
        icon: 'fa-gem'
    },
    {
        id: 'fournitures',
        label: 'Fournitures & Tech',
        icon: 'fa-book'
    },
    {
        id: 'beaute-soins',
        label: 'Beauté & Soins',
        icon: 'fa-spa'
    },
    {
        id: 'epicerie-boissons',
        label: 'Épicerie & Boissons',
        icon: 'fa-basket-shopping'
    },
    {
        id: 'hightech-electronique',
        label: 'High-Tech & Électronique',
        icon: 'fa-laptop'
    },
    {
        id: 'livres-polycopies',
        label: 'Livres & Polycopies',
        icon: 'fa-book-open'
    },
    {
        id: 'sports-loisirs',
        label: 'Sports & Loisirs',
        icon: 'fa-futbol'
    },
    {
        id: 'services',
        label: 'Services Campus',
        icon: 'fa-handshake'
    },
    {
        id: 'autres',
        label: 'Autres',
        icon: 'fa-box'
    }
];
function getCategoryLabel(category) {
    if (!category) return 'Article';
    const raw = String(category).trim();
    const match = CATEGORIES.find((c)=>c.id === raw || c.id === raw.toLowerCase() || c.label === raw);
    if (match) return match.label;
    return raw.replace(/[-_]+/g, ' ').replace(/\b\w/g, (ch)=>ch.toUpperCase());
}
function groupProductsByCategory(products = []) {
    if (!Array.isArray(products) || products.length === 0) return [];
    const officialCategories = CATEGORIES.filter((c)=>c.id !== 'all');
    const byId = new Map(officialCategories.map((c)=>[
            c.id,
            {
                ...c,
                products: []
            }
        ]));
    for (const product of products){
        if (!product) continue;
        const rawCat = String(product.category || '').trim();
        const lowerCat = rawCat.toLowerCase();
        const match = officialCategories.find((c)=>c.id === lowerCat || c.label.toLowerCase() === lowerCat);
        const bucketId = match ? match.id : 'autres';
        const bucket = byId.get(bucketId) || byId.get('autres');
        if (bucket) {
            bucket.products.push(product);
        }
    }
    const sections = [];
    for (const cat of officialCategories){
        const bucket = byId.get(cat.id);
        if (!bucket || bucket.products.length === 0) continue;
        const available = bucket.products.filter((p)=>!isProductUnavailable(p));
        const unavailable = bucket.products.filter((p)=>isProductUnavailable(p));
        sections.push({
            id: bucket.id,
            label: bucket.label,
            icon: bucket.icon,
            products: [
                ...available,
                ...unavailable
            ]
        });
    }
    return sections;
}
function isProductUnavailable(product) {
    if (!product) return true;
    const seller = product.seller;
    const isSuspended = seller ? seller.is_suspended === true || seller.role === 'vendeur_desactive' || seller.role === 'suspendu' : false;
    const isOpen = seller ? seller.is_open !== false && !isSuspended : true;
    const isOutOfStock = product.stock === 0;
    return !isOpen || isOutOfStock || isSuspended;
}
function capExcessSellerProducts(products = []) {
    const countsBySeller = new Map();
    const sorted = [
        ...products
    ].sort((a, b)=>{
        const promoA = a.is_promoted ? 1 : 0;
        const promoB = b.is_promoted ? 1 : 0;
        if (promoA !== promoB) return promoB - promoA;
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });
    return sorted.filter((p)=>{
        if (!p.seller || !p.seller_id) return true;
        const sub = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["computeSubscriptionStatus"])(p.seller);
        const maxAllowed = sub?.maxProducts || 1;
        const used = countsBySeller.get(p.seller_id) || 0;
        if (used >= maxAllowed) {
            return false;
        }
        countsBySeller.set(p.seller_id, used + 1);
        return true;
    });
}
/**
 * Répartit équitablement les produits entre les différentes boutiques (Approche B - Round-Robin).
 * Évite qu'une boutique prolifique monopolisant les publications récentes n'éclipse les autres vendeurs.
 * Mélange aléatoirement l'ordre des boutiques à chaque appel pour assurer une rotation équitable,
 * tout en conservant l'ordre chronologique des produits au sein de chaque boutique.
 *
 * @param {Array<Object>} products - Liste brute des produits actifs
 * @param {Object} [options]
 * @param {boolean} [options.shuffle=true] - Mélanger aléatoirement l'ordre des boutiques pour le tour de rôle
 * @returns {Array<Object>}
 */ /**
 * Répartit équitablement les produits entre les boutiques via un algorithme Round-Robin.
 * @param {Array<Object>} prodsList
 * @param {boolean} shuffle
 * @returns {Array<Object>}
 */ function roundRobinDistribute(prodsList, shuffle) {
    if (!Array.isArray(prodsList) || prodsList.length <= 1) return prodsList || [];
    const sellerQueues = new Map();
    for (const prod of prodsList){
        const sellerKey = prod.seller_id || prod.seller?.id || 'default';
        if (!sellerQueues.has(sellerKey)) {
            sellerQueues.set(sellerKey, []);
        }
        sellerQueues.get(sellerKey).push(prod);
    }
    const sellerKeys = Array.from(sellerQueues.keys());
    if (sellerKeys.length <= 1) return prodsList;
    if (shuffle) {
        for(let i = sellerKeys.length - 1; i > 0; i--){
            const j = Math.floor(Math.random() * (i + 1));
            const temp = sellerKeys[i];
            sellerKeys[i] = sellerKeys[j];
            sellerKeys[j] = temp;
        }
    }
    const result = [];
    let hasMore = true;
    while(hasMore){
        hasMore = false;
        for (const sellerKey of sellerKeys){
            const queue = sellerQueues.get(sellerKey);
            if (queue && queue.length > 0) {
                result.push(queue.shift());
                if (queue.length > 0) {
                    hasMore = true;
                }
            }
        }
    }
    return result;
}
function interleaveProductsBySeller(products, { shuffle = true } = {}) {
    if (!Array.isArray(products) || products.length <= 1) {
        return products || [];
    }
    // Priorisation des produits promus (7 jours avec badge Promo)
    // et relégation systématique des articles indisponibles (rupture/fermé/suspendu) en fin de liste
    const now = Date.now();
    const isPromoted = (p)=>Boolean(p.is_promoted && (!p.promoted_until || new Date(p.promoted_until).getTime() > now));
    const distributeGroup = (group)=>{
        if (group.length <= 1) return group;
        const promoted = group.filter(isPromoted);
        const standard = group.filter((p)=>!isPromoted(p));
        if (promoted.length > 0 && standard.length > 0) {
            return [
                ...roundRobinDistribute(promoted, shuffle),
                ...roundRobinDistribute(standard, shuffle)
            ];
        }
        return roundRobinDistribute(group, shuffle);
    };
    const available = products.filter((p)=>!isProductUnavailable(p));
    const unavailable = products.filter((p)=>isProductUnavailable(p));
    if (unavailable.length === 0) {
        return distributeGroup(products);
    }
    return [
        ...distributeGroup(available),
        ...distributeGroup(unavailable)
    ];
}
async function fetchActiveProducts({ category = 'all', limit = null, offset = 0, retry = 1 } = {}) {
    const controller = new AbortController();
    const timeoutId = setTimeout(()=>{
        controller.abort();
    }, 18000); // 18 secondes pour absorber la latence mobile 3G/4G et le réveil Supabase
    try {
        let query = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('products').select('*').order('created_at', {
            ascending: false
        }).abortSignal(controller.signal);
        // N'applique la pagination range QUE si une limite numérique strictement positive est demandée
        if (typeof limit === 'number' && limit > 0) {
            query = query.range(offset, offset + limit - 1);
        }
        if (category && category !== 'all') {
            const catObj = CATEGORIES.find((c)=>c.id === category || c.label === category);
            if (catObj) {
                query = query.or(`category.eq."${catObj.id}",category.eq."${catObj.label}"`);
            } else {
                query = query.eq('category', category);
            }
        }
        const [{ data, error }, sellersRes] = await Promise.all([
            query,
            fetchPublicSellersList({
                signal: controller.signal
            }).catch(()=>({
                    data: [],
                    error: null
                }))
        ]);
        clearTimeout(timeoutId);
        if (error) throw error;
        const sellerMap = new Map((sellersRes?.data || []).map((s)=>[
                s.id,
                s
            ]));
        const rawProducts = (data || []).map((p)=>({
                ...p,
                seller: p.seller ? stripSensitiveSellerFields(p.seller) : sellerMap.get(p.seller_id) || null
            }));
        const suspendedIds = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$admin$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getSuspendedSellersCache"])();
        const products = rawProducts.filter((p)=>{
            if (!p.seller) return true;
            if (p.seller.role === 'vendeur_desactive' || p.seller.role === 'suspendu' || p.seller.is_suspended === true) {
                return false;
            }
            if (suspendedIds.includes(p.seller.id) || suspendedIds.includes(p.seller_id)) {
                return false;
            }
            // Exclusion si la période d'essai ou l'abonnement du vendeur est expiré
            const sub = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["computeSubscriptionStatus"])(p.seller);
            if (sub.isExpired) {
                return false;
            }
            return true;
        });
        // Masquage des produits en excès au-delà du plafond du pack vendeur
        const cappedProducts = capExcessSellerProducts(products);
        // Répartition équitable par boutique (Approche B : Round-Robin avec permutation aléatoire)
        const distributedProducts = interleaveProductsBySeller(cappedProducts);
        if (category === 'all' && offset === 0 && distributedProducts.length > 0) {
            saveLocalCachedProducts(distributedProducts);
        }
        return distributedProducts;
    } catch (err) {
        clearTimeout(timeoutId);
        const isAbort = err.name === 'AbortError' || err.message?.includes('aborted');
        console.warn(`[CatalogService] ${isAbort ? 'Timeout (18s) réseau mobile atteint' : 'Erreur requête Supabase'}:`, err.message || err);
        // Tentative de rattrapage automatique si échec réseau temporaire
        if (retry > 0) {
            console.info('[CatalogService] Nouvelle tentative de chargement des offres...');
            await new Promise((r)=>setTimeout(r, 800));
            return fetchActiveProducts({
                category,
                limit,
                offset,
                retry: retry - 1
            });
        }
        // Fallback immédiat sur les données en cache (LocalStorage / Mémoire)
        const cached = getLocalCachedProducts();
        if (cached && cached.length > 0) {
            console.info('[CatalogService] Affichage des données de secours depuis le cache local.');
            if (category === 'all') return interleaveProductsBySeller(cached);
            const catObj = CATEGORIES.find((c)=>c.id === category || c.label === category);
            const filteredCached = cached.filter((p)=>p.category === category || catObj && (p.category === catObj.id || p.category === catObj.label));
            return interleaveProductsBySeller(filteredCached);
        }
        // Si aucune donnée n'est disponible, renvoie un tableau vide
        return [];
    }
}
async function searchProducts(query = '', category = 'all') {
    let cache = getLocalCachedProducts();
    if (!cache || cache.length === 0) {
        cache = await fetchActiveProducts({
            category: 'all'
        });
    }
    const cleanQuery = query.toLowerCase().trim();
    const catObj = CATEGORIES.find((c)=>c.id === category || c.label === category);
    return (cache || []).filter((product)=>{
        // 1. Filtre catégorie
        const matchesCategory = category === 'all' || product.category === category || catObj && (product.category === catObj.id || product.category === catObj.label);
        if (!matchesCategory) return false;
        // Si aucune recherche texte, on retient tous les produits de la catégorie
        if (!cleanQuery) return true;
        const title = (product.title || '').toLowerCase();
        const sellerName = product.seller ? `${product.seller.prenom || ''} ${product.seller.nom || ''}`.toLowerCase() : '';
        const categoryLabel = (product.category || '').toLowerCase();
        // Correspondance directe
        if (title.includes(cleanQuery) || sellerName.includes(cleanQuery) || categoryLabel.includes(cleanQuery)) {
            return true;
        }
        // Correspondance floue mot par mot (tolérance Levenshtein <= 2)
        const titleWords = title.split(/\s+/);
        const queryWords = cleanQuery.split(/\s+/);
        const hasFuzzyWordMatch = queryWords.every((qWord)=>{
            if (qWord.length < 3) {
                return title.includes(qWord);
            }
            return titleWords.some((tWord)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$levenshtein$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["levenshteinDistance"])(tWord, qWord) <= 2);
        });
        return hasFuzzyWordMatch;
    });
}
async function fetchTopShops(preloadedProducts = []) {
    const controller = new AbortController();
    const timeoutId = setTimeout(()=>{
        controller.abort();
    }, 15000);
    try {
        const queries = [
            fetchPublicSellersList({
                signal: controller.signal
            }),
            __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('reviews').select('seller_id, rating').abortSignal(controller.signal),
            __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('get_seller_stats').abortSignal(controller.signal)
        ];
        // Évite une requête redondante vers 'products' si le catalogue est déjà en mémoire
        const hasPreloaded = Array.isArray(preloadedProducts) && preloadedProducts.length > 0;
        if (!hasPreloaded) {
            queries.push(__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('products').select('seller_id').abortSignal(controller.signal));
        }
        const results = await Promise.allSettled(queries);
        clearTimeout(timeoutId);
        const sellersRes = results[0];
        const reviewsRes = results[1];
        const statsRpcRes = results[2];
        const prodsRes = !hasPreloaded ? results[3] : null;
        const sellers = sellersRes && sellersRes.status === 'fulfilled' && !sellersRes.value?.error ? sellersRes.value?.data || [] : [];
        if (!sellers || sellers.length === 0) return getLocalCachedTopShops();
        const reviewsList = reviewsRes && reviewsRes.status === 'fulfilled' && !reviewsRes.value?.error ? reviewsRes.value?.data || [] : [];
        const statsRpcList = statsRpcRes && statsRpcRes.status === 'fulfilled' && !statsRpcRes.value?.error ? statsRpcRes.value?.data || [] : [];
        // Dictionnaire des statistiques de commandes livrées (via RPC ou repli)
        const statsMap = new Map();
        if (Array.isArray(statsRpcList)) {
            statsRpcList.forEach((st)=>{
                if (st && st.seller_id) {
                    statsMap.set(st.seller_id, {
                        deliveredOrders: Number(st.delivered_orders_count) || 0,
                        distinctBuyers: Number(st.distinct_buyers_count) || 0
                    });
                }
            });
        }
        // Dictionnaire du nombre de produits actifs par vendeur
        const productCounts = new Map();
        if (hasPreloaded) {
            preloadedProducts.forEach((p)=>{
                const sId = p.seller_id || p.seller?.id;
                if (sId) {
                    productCounts.set(sId, (productCounts.get(sId) || 0) + 1);
                }
            });
        } else {
            const prodsList = prodsRes && prodsRes.status === 'fulfilled' && !prodsRes.value?.error ? prodsRes.value?.data || [] : [];
            prodsList.forEach((p)=>{
                if (p && p.seller_id) {
                    productCounts.set(p.seller_id, (productCounts.get(p.seller_id) || 0) + 1);
                }
            });
        }
        // Filtrer d'éventuels marchands suspendus
        const suspendedIds = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$admin$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getSuspendedSellersCache"])();
        // Calcul et enrichissement des marchands
        let computedSellers = sellers.filter((seller)=>!suspendedIds.includes(seller.id)).map((seller)=>{
            const sellerReviews = reviewsList.filter((r)=>r.seller_id === seller.id);
            const reviewCount = sellerReviews.length;
            const avgRating = reviewCount > 0 ? sellerReviews.reduce((acc, curr)=>acc + (curr.rating || 0), 0) / reviewCount : 0;
            const rpcStats = statsMap.get(seller.id);
            const deliveredOrders = rpcStats ? rpcStats.deliveredOrders : 0;
            const distinctBuyers = rpcStats ? rpcStats.distinctBuyers : 0;
            const activeProducts = productCounts.get(seller.id) || 0;
            const shopName = seller.shop_name || (seller.prenom ? `Boutique ${seller.prenom}` : 'Boutique UIDT');
            return {
                ...seller,
                shop_name: shopName,
                reviewCount,
                avgRating: Number(avgRating.toFixed(1)),
                deliveredOrders,
                distinctBuyers,
                activeProducts
            };
        });
        // FR-18 : Règle Top Vendeurs sous QUOTAS_ENABLED
        // N'afficher que les vendeurs actifs en Pack Business (clé 'pro', 2 000 FCFA)
        // ayant des ventes validées hors même_chambre avec au moins 10 acheteurs distincts.
        if (__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FEATURE_FLAGS"].QUOTAS_ENABLED) {
            const now = Date.now();
            computedSellers = computedSellers.filter((seller)=>{
                const isBusinessPlan = seller.subscription_plan === 'pro' || seller.pack_actuel === 'pro' || (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["resolvePlanKey"])(seller.subscription_plan) === 'pro';
                const isPlanActive = seller.subscription_status === 'active' || seller.subscription_expires_at && new Date(seller.subscription_expires_at).getTime() > now;
                const hasTenDistinctBuyers = (seller.distinctBuyers || 0) >= 10;
                return isBusinessPlan && isPlanActive && hasTenDistinctBuyers;
            });
        }
        // Tri multi-critères :
        // 1. Boutiques ouvertes en priorité
        // 2. Boutiques ayant au moins 1 article en vente en priorité
        // 3. Note moyenne décroissante
        // 4. Volume d'avis clients
        // 5. Volume de commandes livrées avec succès (Piste 2)
        // 6. Nombre total de produits disponibles
        computedSellers.sort((a, b)=>{
            const aOpen = a.is_open !== false ? 1 : 0;
            const bOpen = b.is_open !== false ? 1 : 0;
            if (bOpen !== aOpen) return bOpen - aOpen;
            const aHasProds = a.activeProducts > 0 ? 1 : 0;
            const bHasProds = b.activeProducts > 0 ? 1 : 0;
            if (bHasProds !== aHasProds) return bHasProds - aHasProds;
            if (b.avgRating !== a.avgRating) return b.avgRating - a.avgRating;
            if (b.reviewCount !== a.reviewCount) return b.reviewCount - a.reviewCount;
            if (b.deliveredOrders !== a.deliveredOrders) return b.deliveredOrders - a.deliveredOrders;
            return b.activeProducts - a.activeProducts;
        });
        const topShops = computedSellers.slice(0, 6);
        saveLocalCachedTopShops(topShops);
        return topShops;
    } catch (error) {
        clearTimeout(timeoutId);
        console.warn('[CatalogService] Erreur TopShops, repli sur cache local:', error.message || error);
        return getLocalCachedTopShops();
    }
}
async function fetchSellerProfile(sellerId) {
    if (!sellerId) return null;
    try {
        const { data: sellersList, error } = await fetchPublicSellersList({
            sellerId
        });
        const publicProfile = !error && Array.isArray(sellersList) && sellersList[0] ? sellersList[0] : null;
        if (!publicProfile) {
            const cached = getLocalCachedProducts();
            const found = cached.find((p)=>p.seller_id === sellerId || p.seller?.id === sellerId);
            return found?.seller ? stripSensitiveSellerFields(found.seller) : null;
        }
        // Enrichissement du téléphone uniquement pour un étudiant authentifié
        const contact = await fetchAuthenticatedSellerContact(sellerId);
        if (contact?.telephone) {
            return {
                ...publicProfile,
                telephone: contact.telephone
            };
        }
        return publicProfile;
    } catch (err) {
        console.error('[CatalogService] Exception fetchSellerProfile:', err);
        const cached = getLocalCachedProducts();
        const found = cached.find((p)=>p.seller_id === sellerId || p.seller?.id === sellerId);
        return found?.seller ? stripSensitiveSellerFields(found.seller) : null;
    }
}
async function fetchSellerProducts(sellerId) {
    if (!sellerId) return [];
    try {
        const [{ data, error }, sellerProfile] = await Promise.all([
            __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('products').select('*').eq('seller_id', sellerId).order('created_at', {
                ascending: false
            }),
            fetchSellerProfile(sellerId)
        ]);
        if (error) {
            console.warn('[CatalogService] Erreur fetchSellerProducts:', error);
            const cached = getLocalCachedProducts();
            return cached.filter((p)=>p.seller_id === sellerId || p.seller?.id === sellerId);
        }
        const enriched = (data || []).map((p)=>({
                ...p,
                seller: p.seller ? stripSensitiveSellerFields(p.seller) : sellerProfile
            }));
        return capExcessSellerProducts(enriched);
    } catch (err) {
        console.error('[CatalogService] Exception fetchSellerProducts:', err);
        const cached = getLocalCachedProducts();
        return cached.filter((p)=>p.seller_id === sellerId || p.seller?.id === sellerId);
    }
}
async function fetchProductById(productId) {
    if (!productId) return null;
    // 1. Recherche dans le cache local
    const cachedProducts = getLocalCachedProducts();
    const foundCached = cachedProducts.find((p)=>String(p.id) === String(productId));
    if (foundCached) return foundCached;
    // 2. Requête Supabase si non présent en cache
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('products').select('*').eq('id', productId).single();
        if (error || !data) {
            console.warn('[CatalogService] Erreur fetchProductById:', error);
            return null;
        }
        const sellerProfile = data.seller_id ? await fetchSellerProfile(data.seller_id) : null;
        return {
            ...data,
            seller: sellerProfile
        };
    } catch (err) {
        console.error('[CatalogService] Exception fetchProductById:', err);
        return null;
    }
}
const __TURBOPACK__default__export__ = {
    CATEGORIES,
    clearProductsCache,
    fetchActiveProducts,
    interleaveProductsBySeller,
    fetchProductById,
    searchProducts,
    fetchTopShops,
    fetchSellerProfile,
    fetchSellerProducts,
    fetchAuthenticatedSellerContact
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/services/favorites-store.js [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "favoritesStore",
    ()=>favoritesStore,
    "getFavoriteIds",
    ()=>getFavoriteIds,
    "getFavoritesCount",
    ()=>getFavoritesCount,
    "isFavorite",
    ()=>isFavorite,
    "subscribeFavorites",
    ()=>subscribeFavorites,
    "toggleFavorite",
    ()=>toggleFavorite
]);
/**
 * Store de gestion des articles favoris (Coup de cœur) Campus Market.
 * Persiste instantanément dans LocalStorage (`campus_market_favorites`)
 * et fonctionne sans compte obligatoire (modèle invité mobile-first).
 */ const FAVORITES_STORAGE_KEY = 'campus_market_favorites';
class FavoritesStore {
    constructor(){
        this.ids = this._load();
        this.listeners = new Set();
    }
    _load() {
        if (typeof localStorage === 'undefined') return new Set();
        try {
            const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return new Set(Array.isArray(parsed) ? parsed.filter(Boolean).map(String) : []);
        } catch (err) {
            console.warn('[FavoritesStore] Erreur lecture favoris:', err);
            return new Set();
        }
    }
    _persistAndNotify() {
        if (typeof localStorage !== 'undefined') {
            try {
                localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([
                    ...this.ids
                ]));
            } catch (err) {
                console.warn('[FavoritesStore] Erreur sauvegarde favoris:', err);
            }
        }
        const list = this.getFavoriteIds();
        const count = list.length;
        this.listeners.forEach((listener)=>{
            try {
                listener({
                    ids: list,
                    count
                });
            } catch (err) {
                console.error('[FavoritesStore] Erreur abonné favoris:', err);
            }
        });
    }
    subscribe(listener) {
        if (typeof listener === 'function') {
            this.listeners.add(listener);
            listener({
                ids: this.getFavoriteIds(),
                count: this.getCount()
            });
        }
        return ()=>this.listeners.delete(listener);
    }
    getFavoriteIds() {
        return [
            ...this.ids
        ];
    }
    getCount() {
        return this.ids.size;
    }
    isFavorite(productId) {
        if (productId === null || productId === undefined) return false;
        return this.ids.has(String(productId));
    }
    /**
     * Bascule l'état favori d'un article.
     * @param {string|number} productId
     * @returns {boolean} Nouvel état (true = ajouté aux favoris, false = retiré)
     */ toggleFavorite(productId) {
        if (productId === null || productId === undefined) return false;
        const key = String(productId);
        let added = false;
        if (this.ids.has(key)) {
            this.ids.delete(key);
            added = false;
        } else {
            this.ids.add(key);
            added = true;
        }
        this._persistAndNotify();
        return added;
    }
    clearFavorites() {
        this.ids.clear();
        this._persistAndNotify();
    }
}
const favoritesStore = new FavoritesStore();
const isFavorite = (productId)=>favoritesStore.isFavorite(productId);
const toggleFavorite = (productId)=>favoritesStore.toggleFavorite(productId);
const getFavoriteIds = ()=>favoritesStore.getFavoriteIds();
const getFavoritesCount = ()=>favoritesStore.getCount();
const subscribeFavorites = (listener)=>favoritesStore.subscribe(listener);
const __TURBOPACK__default__export__ = favoritesStore;
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/services/order-service.js [app-client] (ecmascript) <locals>",((__turbopack_context__) => {


__turbopack_context__.s([
    "buildOrderPayload",
    ()=>buildOrderPayload,
    "cancelOrderByBuyer",
    ()=>cancelOrderByBuyer,
    "clearPendingOfflineOrders",
    ()=>clearPendingOfflineOrders,
    "createOrder",
    ()=>createOrder,
    "default",
    ()=>__TURBOPACK__default__export__,
    "fetchBuyerOrders",
    ()=>fetchBuyerOrders,
    "fetchLiveOrderStatus",
    ()=>fetchLiveOrderStatus,
    "generateOrderReference",
    ()=>generateOrderReference,
    "getPendingOfflineOrders",
    ()=>getPendingOfflineOrders,
    "savePendingOrdersLocally",
    ()=>savePendingOrdersLocally,
    "submitOrderReview",
    ()=>submitOrderReview,
    "syncPendingOrders",
    ()=>syncPendingOrders
]);
/**
 * Service de gestion des commandes Campus Market.
 *
 * RÈGLE MÉTIER & SÉCURITÉ :
 * Le compte acheteur est facultatif : un étudiant peut commander sans compte (invité, `buyer_id = null`)
 * ou avec son compte connecté (`buyer_id = auth.uid()`), conformément aux politiques RLS Supabase.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/supabase.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$cart$2d$store$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/cart-store.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$review$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/review-service.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$security$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/utils/security.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$quota$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/quota-service.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$catalog$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/catalog-service.js [app-client] (ecmascript)");
;
;
;
;
;
;
const OFFLINE_QUEUE_KEY = 'pending_sync_orders';
function generateOrderReference() {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `#CM-${randomSuffix}`;
}
function getPendingOfflineOrders() {
    try {
        const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        console.warn('[OrderService] Erreur lecture queue hors-ligne:', e);
        return [];
    }
}
function savePendingOrdersLocally(orders) {
    try {
        const existing = getPendingOfflineOrders();
        const updated = [
            ...existing,
            ...orders
        ];
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(updated));
    } catch (e) {
        console.error('[OrderService] Erreur sauvegarde locale des commandes:', e);
    }
}
function clearPendingOfflineOrders(remaining = []) {
    if (remaining.length === 0) {
        localStorage.removeItem(OFFLINE_QUEUE_KEY);
    } else {
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
    }
}
async function syncPendingOrders() {
    if (!navigator.onLine) {
        return {
            syncedCount: 0,
            error: 'Toujours hors-ligne'
        };
    }
    const pending = getPendingOfflineOrders();
    if (pending.length === 0) {
        return {
            syncedCount: 0,
            error: null
        };
    }
    try {
        const { data: authData } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getUser();
        const userId = authData?.user?.id || null;
        const sanitizedPending = pending.map((ord)=>({
                ...ord,
                buyer_id: userId || null
            }));
        const { error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').insert(sanitizedPending);
        if (error) throw error;
        const count = pending.length;
        clearPendingOfflineOrders();
        console.log(`✅ [OrderService] ${count} commande(s) hors-ligne synchronisée(s) avec succès.`);
        // Émission d'un événement global pour informer l'UI
        window.dispatchEvent(new CustomEvent('campus-market:orders-synced', {
            detail: {
                count
            }
        }));
        return {
            syncedCount: count,
            error: null
        };
    } catch (err) {
        console.error('[OrderService] Échec de synchronisation des commandes hors-ligne:', err);
        return {
            syncedCount: 0,
            error: err
        };
    }
}
// Écoute automatique du rétablissement de la connectivité réseau
if ("TURBOPACK compile-time truthy", 1) {
    window.addEventListener('online', ()=>{
        console.log('[OrderService] Connexion Internet rétablie. Tentative de synchronisation...');
        syncPendingOrders();
    });
}
function buildOrderPayload({ clientNom, clientPrenom, clientTelephone, pavillon, chambre, paymentMethod = 'cash', items = [], buyerId = null }) {
    const buyerName = `${clientPrenom} ${clientNom}`.trim();
    const fullDeliveryAddress = `${pavillon}, Chambre ${chambre}`.trim();
    const validMethods = [
        'cash',
        'wave',
        'om'
    ];
    const normalizedMethod = typeof paymentMethod === 'string' ? paymentMethod.toLowerCase().trim() : 'cash';
    const finalPaymentMethod = validMethods.includes(normalizedMethod) ? normalizedMethod : 'cash';
    return items.map((item)=>{
        const quantity = Math.max(1, parseInt(item.quantity, 10) || 1);
        const unitPrice = Number(item.price) || 0;
        return {
            buyer_name: buyerName,
            buyer_phone: String(clientTelephone).trim(),
            delivery_address: fullDeliveryAddress,
            payment_method: finalPaymentMethod,
            seller_id: item.seller_id || item.seller?.id,
            product_id: item.id || item.product_id,
            price: unitPrice * quantity,
            quantity,
            status: 'pending',
            buyer_id: buyerId || null
        };
    });
}
async function createOrder({ clientNom, clientPrenom, clientTelephone, pavillon, chambre, paymentMethod = 'cash', items = [] }) {
    if (!items || items.length === 0) {
        throw new Error('Le panier est vide. Impossible de passer la commande.');
    }
    if (!clientPrenom || !clientNom || !clientTelephone) {
        throw new Error('Veuillez renseigner vos coordonnées (Prénom, Nom, Téléphone).');
    }
    if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$security$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isValidSenegalPhone"])(clientTelephone)) {
        throw new Error('Numéro de téléphone invalide. Veuillez renseigner un numéro sénégalais valide à 9 chiffres (ex: 77 123 45 67).');
    }
    if (!pavillon || !chambre) {
        throw new Error('Veuillez indiquer votre lieu de livraison (Pavillon et Chambre).');
    }
    const reference = generateOrderReference();
    // Rattachement optionnel à la session acheteur si connecté (null pour un achat invité sans compte)
    let buyerId = null;
    try {
        const { data: authData } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getUser();
        if (authData?.user?.id) {
            buyerId = authData.user.id;
        }
    } catch  {
        buyerId = null;
    }
    // 1. Vérification et rattachement dynamique de seller_id pour chaque article du panier
    for (const item of items){
        if (!item.seller_id && !item.seller?.id && !item.sellerId) {
            const prodId = item.id || item.product_id;
            if (prodId) {
                try {
                    const { data: prodData } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('products').select('seller_id').eq('id', prodId).maybeSingle();
                    if (prodData?.seller_id) {
                        item.seller_id = prodData.seller_id;
                        const contact = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$catalog$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fetchAuthenticatedSellerContact"])(prodData.seller_id);
                        if (contact) {
                            item.seller = contact;
                            item.seller_name = `${contact.prenom || ''} ${contact.nom || ''}`.trim();
                            item.seller_phone = contact.telephone || '';
                            item.seller_pavillon = contact.pavillon || '';
                            item.seller_shop_name = contact.shop_name || '';
                        }
                    }
                } catch (fetchErr) {
                    console.warn('[OrderService] Erreur récupération seller_id pour produit:', prodId, fetchErr);
                }
            }
        }
    }
    const missingSeller = items.find((i)=>!i.seller_id && !i.seller?.id && !i.sellerId);
    if (missingSeller) {
        throw new Error(`Impossible d'identifier le vendeur pour l'article "${missingSeller.title || 'sélectionné'}". Veuillez retirer cet article et réessayer.`);
    }
    // 1.5. Contrôle Anti-Fraude (FR-03, FR-04, FR-05) et Quotas Serveur (FR-17)
    const distinctSellerIds = [
        ...new Set(items.map((i)=>i.seller_id || i.seller?.id || i.sellerId).filter(Boolean))
    ];
    const sameRoomMap = new Map();
    for (const sId of distinctSellerIds){
        const quotaCheck = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$quota$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["checkAndReserveOrderQuota"])({
            sellerId: sId,
            buyerPhone: clientTelephone,
            buyerPavillon: pavillon,
            buyerChambre: chambre,
            buyerId
        });
        if (quotaCheck?.isSameRoom) {
            sameRoomMap.set(sId, true);
        }
    }
    // 2. Préparation rigoureuse des lignes de commandes pour Supabase (strictement conformes aux 10 colonnes)
    const ordersToInsert = buildOrderPayload({
        clientNom,
        clientPrenom,
        clientTelephone,
        pavillon,
        chambre,
        paymentMethod,
        items,
        buyerId
    });
    // Gestion du mode hors-ligne immédiat
    if (!navigator.onLine) {
        savePendingOrdersLocally(ordersToInsert);
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$cart$2d$store$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["clearCart"])();
        return {
            success: true,
            reference,
            isOffline: true,
            message: 'Commande enregistrée hors-ligne. Elle sera expédiée dès le retour de votre connexion.'
        };
    }
    try {
        // Tentative d'insertion avec colonne reference et is_same_room
        const payloadWithRef = ordersToInsert.map((ord)=>({
                ...ord,
                reference,
                is_same_room: Boolean(sameRoomMap.get(ord.seller_id))
            }));
        let insertError = null;
        // On effectue un insert SANS .select() pour utiliser "Prefer: return=minimal".
        // RÈGLE RLS CRUCIALE : Les acheteurs non-connectés (invités) ne disposent pas
        // de permission SELECT sur la table orders (pour protéger la vie privée des étudiants).
        // Par conséquent, un .select() ou RETURNING * déclenche une erreur RLS 42501 et annule l'insertion.
        // L'insertion sans .select() utilise Prefer: return=minimal et réussit toujours.
        const { error: errWithRef } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').insert(payloadWithRef);
        if (errWithRef) {
            // Si la colonne 'is_same_room' manque mais que 'reference' existe, conserver 'reference'
            if (errWithRef.message && (errWithRef.message.includes('is_same_room') || errWithRef.message.includes('reference') || errWithRef.message.includes('column'))) {
                const payloadOnlyRef = ordersToInsert.map((ord)=>({
                        ...ord,
                        reference
                    }));
                const { error: errOnlyRef } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').insert(payloadOnlyRef);
                if (errOnlyRef) {
                    if (errOnlyRef.message && (errOnlyRef.message.includes('reference') || errOnlyRef.message.includes('column'))) {
                        const { error: errCore } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').insert(ordersToInsert);
                        if (errCore) insertError = errCore;
                    } else {
                        insertError = errOnlyRef;
                    }
                }
            } else {
                insertError = errWithRef;
            }
        }
        if (insertError) {
            // En cas d'échec réseau imprévu, fallback dans la file hors-ligne
            if (insertError.message && (insertError.message.includes('fetch') || insertError.message.includes('network') || insertError.message.includes('Failed to fetch'))) {
                savePendingOrdersLocally(ordersToInsert);
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$cart$2d$store$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["clearCart"])();
                return {
                    success: true,
                    reference,
                    isOffline: true,
                    message: 'Réseau instable. Commande mise en file d’attente locale pour synchronisation.'
                };
            }
            throw insertError;
        }
        // Succès : vidage automatique du panier
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$cart$2d$store$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["clearCart"])();
        // Déclenchement asynchrone sécurisé de la notification Web Push vers le téléphone du marchand (en veille)
        try {
            const sellerIds = [
                ...new Set(ordersToInsert.map((o)=>o.seller_id).filter(Boolean))
            ];
            const totalPrice = ordersToInsert.reduce((sum, o)=>sum + (Number(o.price) || 0), 0);
            const deliveryLocation = `${pavillon || ''} - ${chambre || ''}`.trim();
            const pushPromises = sellerIds.map((sId)=>fetch('/api/send-order-push', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    keepalive: true,
                    body: JSON.stringify({
                        sellerId: sId,
                        buyerName: `${clientPrenom} ${clientNom}`.trim(),
                        totalPrice,
                        deliveryLocation,
                        orderReference: reference
                    })
                }).then(async (res)=>{
                    if (!res.ok) {
                        const errText = await res.text().catch(()=>'');
                        console.warn(`[OrderService] /api/send-order-push HTTP ${res.status}:`, errText);
                        return;
                    }
                    const data = await res.json().catch(()=>null);
                    if (data && data.sentCount === 0 && !data.deduplicated) {
                        console.warn('[OrderService] Notification push non délivrée au vendeur:', data.message || 'aucun appareil abonné');
                    }
                }).catch((pushErr)=>{
                    console.warn('[OrderService] Push non-bloquant:', pushErr);
                }));
            // Attente courte bornée (1500ms max) pour laisser le temps au navigateur mobile d'initier la requête
            await Promise.race([
                Promise.allSettled(pushPromises),
                new Promise((resolve)=>setTimeout(resolve, 1500))
            ]);
        } catch  {
        // Envoi push non bloquant
        }
        const firstItem = items[0] || {};
        const firstSellerId = firstItem.seller_id || firstItem.seller?.id || firstItem.sellerId;
        let sellerContact = null;
        if (firstSellerId && !firstItem.seller_phone && !firstItem.seller?.telephone) {
            sellerContact = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$catalog$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fetchAuthenticatedSellerContact"])(firstSellerId);
        }
        const sellerName = firstItem.seller_name || (sellerContact ? `${sellerContact.prenom || ''} ${sellerContact.nom || ''}`.trim() : '') || (firstItem.seller ? `${firstItem.seller.prenom || ''} ${firstItem.seller.nom || ''}`.trim() : 'Vendeur UIDT');
        const sellerPhone = firstItem.seller_phone || firstItem.seller?.telephone || sellerContact?.telephone || '';
        const sellerPavillon = firstItem.seller_pavillon || firstItem.seller?.pavillon || sellerContact?.pavillon || '';
        const sellerChambre = firstItem.seller_chambre || firstItem.seller?.chambre || '';
        const sellerShopName = firstItem.seller_shop_name || firstItem.seller?.shop_name || sellerContact?.shop_name || '';
        return {
            success: true,
            reference,
            isOffline: false,
            orders: ordersToInsert,
            orderId: reference,
            sellerName,
            sellerPhone,
            sellerPavillon,
            sellerChambre,
            sellerShopName
        };
    } catch (err) {
        console.error('[OrderService] Erreur lors de l’insertion de la commande:', err);
        throw new Error(err.message || 'Erreur lors de l’envoi de votre commande. Veuillez réessayer.');
    }
}
async function fetchLiveOrderStatus({ orderId, reference, phone } = {}) {
    if (!orderId && !reference) return null;
    try {
        const targetRef = reference || (orderId ? `#CMD-${orderId.slice(0, 6).toUpperCase()}` : '');
        // 1. Appel RPC sécurisé (track_order_secure)
        const { data: rpcData, error: rpcErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('track_order_secure', {
            p_reference: targetRef,
            p_phone: phone || ''
        });
        if (!rpcErr && Array.isArray(rpcData) && rpcData.length > 0) {
            return rpcData[0];
        }
        // 2. Repli direct si utilisateur authentifié ou si RLS le permet
        const isUuid = typeof orderId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId.trim());
        const fallbackFilterCol = isUuid ? 'id' : 'reference';
        const fallbackFilterVal = isUuid ? orderId.trim() : targetRef || String(orderId || '').trim();
        if (fallbackFilterVal) {
            const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').select('id, status, price, quantity, delivery_address, created_at, seller_id').eq(fallbackFilterCol, fallbackFilterVal).limit(1).maybeSingle();
            if (!error && data) {
                const contact = data.seller_id ? await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$catalog$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fetchAuthenticatedSellerContact"])(data.seller_id) : null;
                return {
                    ...data,
                    seller_name: contact ? `${contact.prenom || ''} ${contact.nom || ''}`.trim() : 'Vendeur UIDT',
                    seller_phone: contact?.telephone || '',
                    seller_pavillon: contact?.pavillon || '',
                    seller_chambre: '',
                    seller_shop_name: contact?.shop_name || ''
                };
            }
        }
        return null;
    } catch (err) {
        console.warn('[OrderService] Erreur fetchLiveOrderStatus:', err);
        return null;
    }
}
async function fetchBuyerOrders() {
    try {
        const { data: authData } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getUser();
        const userId = authData?.user?.id;
        if (!userId) return [];
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').select('id, reference, buyer_name, buyer_phone, delivery_address, payment_method, price, quantity, status, created_at, seller_id, product_id, product:product_id(title, image_url)').eq('buyer_id', userId).order('created_at', {
            ascending: false
        }).limit(30);
        if (error || !Array.isArray(data)) return [];
        const sellerIds = [
            ...new Set(data.map((r)=>r.seller_id).filter(Boolean))
        ];
        const contactMap = new Map();
        await Promise.all(sellerIds.map(async (sId)=>{
            const c = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$catalog$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["fetchAuthenticatedSellerContact"])(sId);
            if (c) contactMap.set(sId, c);
        }));
        return data.map((row)=>{
            const contact = contactMap.get(row.seller_id) || null;
            return {
                ...row,
                orderId: row.id,
                seller_name: contact ? `${contact.prenom || ''} ${contact.nom || ''}`.trim() : 'Vendeur UIDT',
                seller_phone: contact?.telephone || '',
                seller_pavillon: contact?.pavillon || '',
                seller_chambre: '',
                seller_shop_name: contact?.shop_name || '',
                date: row.created_at
            };
        });
    } catch  {
        return [];
    }
}
async function cancelOrderByBuyer(params) {
    const orderIdOrRef = typeof params === 'object' && params !== null ? params.orderId || params.id || params.reference : params;
    const phone = typeof params === 'object' && params !== null ? params.phone || params.buyer_phone || params.telephone || '' : '';
    if (!orderIdOrRef) throw new Error('Identifiant ou référence de commande requis.');
    const cleanTarget = String(orderIdOrRef).trim();
    // 1. Tentative d'annulation via la fonction RPC sécurisée (gère acheteurs anonymes & validation 'pending')
    try {
        const { data: rpcData, error: rpcErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('cancel_order_by_buyer', {
            p_reference_or_id: cleanTarget,
            p_phone: phone ? String(phone).trim() : ''
        });
        if (!rpcErr && rpcData) {
            if (!rpcData.success) {
                throw new Error(rpcData.message || 'Impossible d’annuler cette commande.');
            }
            return rpcData;
        }
        // Si la RPC a retourné une erreur métier explicite (autre que fonction inexistante)
        if (rpcErr && !rpcErr.message?.includes('function') && !rpcErr.message?.includes('does not exist')) {
            console.warn('[OrderService] Erreur RPC cancel_order_by_buyer:', rpcErr);
            throw new Error(rpcErr.message);
        }
    } catch (rpcEx) {
        if (!rpcEx.message?.includes('function') && !rpcEx.message?.includes('does not exist')) {
            throw rpcEx;
        }
    }
    // 2. Repli direct si utilisateur authentifié ou si RLS le permet
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanTarget);
    // Contrôle d'état préalable : l'annulation par le client n'est plus faisable si la commande est en livraison ou livrée
    try {
        let check = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').select('id, status, seller_phone');
        if (isUUID) check = check.eq('id', cleanTarget);
        else check = check.eq('reference', cleanTarget);
        const { data: existingOrd } = await check.maybeSingle();
        if (existingOrd) {
            if (existingOrd.status === 'shipped') {
                throw new Error("Cette commande est déjà en cours de livraison et ne peut plus être annulée. Veuillez contacter directement le vendeur.");
            }
            if (existingOrd.status === 'delivered') {
                throw new Error("Cette commande a déjà été livrée et ne peut plus être annulée.");
            }
        }
    } catch (checkErr) {
        if (checkErr.message?.includes('livraison') || checkErr.message?.includes('livrée')) {
            throw checkErr;
        }
    }
    let updatePayload = {
        status: 'cancelled',
        cancelled_by: 'buyer'
    };
    let query = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').update(updatePayload).in('status', [
        'pending',
        'confirmed',
        'processing'
    ]);
    if (isUUID) {
        query = query.eq('id', cleanTarget);
    } else {
        query = query.eq('reference', cleanTarget);
    }
    let { data, error } = await query.select();
    if (error) {
        // Fallback gracieux si la colonne cancelled_by n'existe pas encore en base distante
        if (error.message?.includes('cancelled_by') || error.code === '42703') {
            let fallbackQuery = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').update({
                status: 'cancelled'
            }).in('status', [
                'pending',
                'confirmed',
                'processing'
            ]);
            if (isUUID) {
                fallbackQuery = fallbackQuery.eq('id', cleanTarget);
            } else {
                fallbackQuery = fallbackQuery.eq('reference', cleanTarget);
            }
            const fallbackRes = await fallbackQuery.select();
            if (fallbackRes.error) {
                throw new Error(`Échec d'annulation de la commande: ${fallbackRes.error.message}`);
            }
            data = fallbackRes.data;
        } else {
            throw new Error(`Échec d'annulation de la commande: ${error.message}`);
        }
    }
    if (!data || data.length === 0) {
        throw new Error("Cette commande ne peut plus être annulée (déjà en livraison, livrée ou annulée).");
    }
    return data[0];
}
async function submitOrderReview({ sellerId, orderId = null, rating, comment = '', buyerName = '' }) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$review$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["submitReview"])({
        sellerId,
        orderId,
        rating,
        comment,
        buyerName
    });
}
;
const __TURBOPACK__default__export__ = {
    createOrder,
    buildOrderPayload,
    generateOrderReference,
    syncPendingOrders,
    getPendingOfflineOrders,
    fetchLiveOrderStatus,
    fetchBuyerOrders,
    cancelOrderByBuyer,
    submitOrderReview,
    confirmOrderReceiptByBuyer: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$quota$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["confirmOrderReceiptByBuyer"]
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/services/quota-service.js [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "checkAndReserveOrderQuota",
    ()=>checkAndReserveOrderQuota,
    "confirmOrderReceiptByBuyer",
    ()=>confirmOrderReceiptByBuyer,
    "consumeFreeBusinessAd",
    ()=>consumeFreeBusinessAd,
    "default",
    ()=>__TURBOPACK__default__export__,
    "getDakarMonthStartDate",
    ()=>getDakarMonthStartDate,
    "getDakarNextMonthResetDate",
    ()=>getDakarNextMonthResetDate,
    "getSellerQuotaConsumption",
    ()=>getSellerQuotaConsumption,
    "useProductPromotion",
    ()=>useProductPromotion
]);
/**
 * Service centralisé de gestion et contrôle des quotas vendeurs (FR-17).
 * Campus Market - Université Iba Der Thiam de Thiès (UIDT).
 *
 * Ce module est conçu pour être 100% réutilisable pour les futurs packs Pro et Business.
 * Tous les contrôles critiques sont scellés et validés côté serveur.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/supabase.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/config/subscription.js [app-client] (ecmascript)");
;
;
function getDakarMonthStartDate() {
    const now = new Date();
    // UTC / Dakar sont au même méridien GMT
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
}
function getDakarNextMonthResetDate() {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0, 0));
}
async function getSellerQuotaConsumption(sellerId) {
    if (!sellerId) return null;
    // Si le moteur de quotas est désactivé par feature flag, renvoi de quotas ouverts
    if (!__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FEATURE_FLAGS"].QUOTAS_ENABLED) {
        return {
            enabled: false,
            packId: 'standard',
            packName: 'Formule Active',
            activeProducts: {
                current: 1,
                max: 10,
                percent: 10
            },
            monthlyOrders: {
                current: 0,
                max: 999999,
                percent: 0
            },
            validatedSales: {
                current: 0,
                max: 999999,
                percent: 0
            },
            ongoingOrdersCount: 0,
            isNearLimit: false,
            isAtLimit: false,
            resetDate: getDakarNextMonthResetDate()
        };
    }
    try {
        // 1. Récupération du profil vendeur
        const { data: profile, error: profErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('id, role, subscription_plan, subscription_status, subscription_expires_at, trial_ends_at, pack_actuel, date_bascule, max_products, promotions_used_this_period, promotions_period_start, free_ads_used_this_month, free_ads_period_start').eq('id', sellerId).maybeSingle();
        if (profErr || !profile) {
            return null;
        }
        // Les administrateurs marchands ont 10 produits actifs permanents sans blocage de quota
        if (profile.role === 'superadmin') {
            return {
                enabled: false,
                isSuperAdmin: true,
                packId: 'superadmin',
                packName: 'Admin Marchand',
                activeProducts: {
                    current: 10,
                    max: 10,
                    percent: 100
                },
                monthlyOrders: {
                    current: 0,
                    max: 999999,
                    percent: 0
                },
                validatedSales: {
                    current: 0,
                    max: 999999,
                    percent: 0
                },
                ongoingOrdersCount: 0,
                isNearLimit: false,
                isAtLimit: false,
                resetDate: null
            };
        }
        const now = new Date();
        const isPaidActive = profile.subscription_expires_at && new Date(profile.subscription_expires_at) > now;
        let packId = 'decouverte';
        if (isPaidActive) {
            packId = profile.subscription_plan || 'starter';
        } else if (profile.pack_actuel && profile.pack_actuel !== 'essai_7j') {
            packId = profile.pack_actuel;
        }
        const planConfig = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"][packId] || __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"].decouverte;
        const maxActiveProducts = isPaidActive ? planConfig.max_produits || planConfig.maxProducts || 5 : planConfig.max_produits || planConfig.maxProducts || 1;
        const maxOrders = planConfig.maxOrdersPerMonth !== undefined && planConfig.maxOrdersPerMonth !== null ? planConfig.maxOrdersPerMonth : 999999;
        const maxSales = planConfig.max_ventes_mois !== undefined && planConfig.max_ventes_mois !== null ? planConfig.max_ventes_mois : 999999;
        // 2. Comptage des produits actifs
        let activeProductsCount = 0;
        try {
            const { count } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('products').select('id', {
                count: 'exact',
                head: true
            }).eq('seller_id', sellerId).neq('stock', 0);
            activeProductsCount = count || 0;
        } catch  {}
        // 3. Détermination de la date de début de comptage
        let startDate = getDakarMonthStartDate();
        if (__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["COMPTEURS_DEPUIS_BASCULE"] && profile.date_bascule) {
            const basculeDate = new Date(profile.date_bascule);
            if (basculeDate > startDate) {
                startDate = basculeDate;
            }
        }
        // 4. Comptage des commandes reçues dans la période
        let monthlyOrdersCount = 0;
        let validatedSalesCount = 0;
        let ongoingOrdersCount = 0;
        try {
            const { data: orders } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').select('id, status, created_at, buyer_confirmed_at, is_same_room').eq('seller_id', sellerId).gte('created_at', startDate.toISOString());
            if (Array.isArray(orders)) {
                monthlyOrdersCount = orders.length;
                orders.forEach((o)=>{
                    if (o.status === 'delivered' && o.buyer_confirmed_at && !o.is_same_room) {
                        validatedSalesCount++;
                    } else if ([
                        'pending',
                        'confirmed',
                        'processing',
                        'shipped'
                    ].includes(o.status)) {
                        ongoingOrdersCount++;
                    }
                });
            }
        } catch  {}
        // Calculs des pourcentages et alertes
        const ordersPercent = Math.min(100, Math.round(monthlyOrdersCount / maxOrders * 100));
        const salesEngaged = validatedSalesCount + ongoingOrdersCount;
        const salesPercent = Math.min(100, Math.round(salesEngaged / maxSales * 100));
        const isNearLimit = ordersPercent >= 80 || salesPercent >= 80;
        const isAtLimit = monthlyOrdersCount >= maxOrders || salesEngaged >= maxSales || activeProductsCount >= maxActiveProducts;
        return {
            enabled: true,
            packId,
            packName: planConfig.name || 'Pack Découverte',
            activeProducts: {
                current: activeProductsCount,
                max: maxActiveProducts,
                percent: Math.min(100, Math.round(activeProductsCount / maxActiveProducts * 100))
            },
            monthlyOrders: {
                current: monthlyOrdersCount,
                max: maxOrders,
                percent: ordersPercent
            },
            validatedSales: {
                current: validatedSalesCount,
                ongoing: ongoingOrdersCount,
                engaged: salesEngaged,
                max: maxSales,
                percent: salesPercent
            },
            promotions: {
                used: Number(profile.promotions_used_this_period) || 0,
                max: planConfig.promos_par_periode !== undefined ? planConfig.promos_par_periode : planConfig.allowPromotions ? 1 : 0,
                remaining: Math.max(0, (planConfig.promos_par_periode !== undefined ? planConfig.promos_par_periode : planConfig.allowPromotions ? 1 : 0) - (Number(profile.promotions_used_this_period) || 0)),
                frequency: planConfig.periode_promo || (packId === 'pro' ? 'week' : 'month'),
                resetPeriodText: planConfig.periode_promo === 'week' || packId === 'pro' ? 'cette semaine' : 'ce mois-ci',
                nextResetDayText: planConfig.periode_promo === 'week' || packId === 'pro' ? 'lundi' : 'le 1er du mois',
                allowed: Boolean(planConfig.allowPromotions)
            },
            freeAds: {
                used: Number(profile.free_ads_used_this_month) || 0,
                max: planConfig.freeAdsPerMonth || 0,
                remaining: Math.max(0, (planConfig.freeAdsPerMonth || 0) - (Number(profile.free_ads_used_this_month) || 0)),
                allowed: (planConfig.freeAdsPerMonth || 0) > 0
            },
            allowTopShops: Boolean(planConfig.allowTopShops),
            isNearLimit,
            isAtLimit,
            resetDate: getDakarNextMonthResetDate(),
            rawProfile: profile
        };
    } catch (err) {
        console.warn('[QuotaService] Erreur calcul quotas marchand:', err);
        return null;
    }
}
async function consumeFreeBusinessAd(adId) {
    if (!adId) {
        throw new Error('Identifiant d\'annonce requis pour consommer une annonce offerte.');
    }
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('consume_free_business_ad', {
            p_ad_id: adId
        });
        if (error) {
            throw new Error(error.message);
        }
        return data || {
            success: true
        };
    } catch (err) {
        console.error('[QuotaService] Erreur consommation annonce offerte Business :', err);
        throw err;
    }
}
async function useProductPromotion(productId) {
    if (!productId) {
        throw new Error('Identifiant produit requis pour appliquer une promotion.');
    }
    // Contrôle préalable pour les comptes SuperAdmin (Promotions illimitées directes)
    try {
        const { data: { user } } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getUser();
        if (user) {
            const { data: prof } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('role').eq('id', user.id).single();
            if (prof && prof.role === 'superadmin') {
                const promotedUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
                const { error: prodErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('products').update({
                    is_promoted: true,
                    promoted_until: promotedUntil,
                    is_active: true,
                    quota_status: 'actif'
                }).eq('id', productId).eq('seller_id', user.id);
                if (prodErr) throw new Error(`Impossible d'activer la promotion : ${prodErr.message}`);
                return {
                    success: true,
                    message: 'Produit mis en avant avec succès pour 7 jours (Privilège Admin Marchand ♾️) ! 🔥',
                    promoted_until: promotedUntil,
                    promotions_remaining: 999
                };
            }
        }
    } catch (adminCheckErr) {
        // En cas d'erreur de vérification admin, poursuivre le flux normal
        if (adminCheckErr.message?.includes('Impossible d\'activer')) throw adminCheckErr;
    }
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('use_product_promotion', {
            p_product_id: productId
        });
        if (!error && data) {
            return data;
        }
        // Si l'erreur n'est pas "function does not exist", propager l'erreur serveur (ex: quota dépassé)
        if (error && !error.message?.includes('function') && !error.message?.includes('does not exist')) {
            throw new Error(error.message);
        }
    } catch (rpcErr) {
        if (!rpcErr.message?.includes('function') && !rpcErr.message?.includes('does not exist')) {
            throw rpcErr;
        }
    }
    // Repli gracieux direct côté Supabase si la fonction RPC n'est pas encore déployée
    const { data: { user } } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getUser();
    if (!user) throw new Error('Authentification requise pour promouvoir un article.');
    const { data: profile, error: profErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('*').eq('id', user.id).single();
    if (profErr || !profile) throw new Error('Profil vendeur introuvable.');
    const promoQuota = computePromotionQuota(profile);
    if (!promoQuota.allowed) {
        return {
            success: false,
            message: 'La mise en avant de produit est réservée aux formules Pro (1/mois) et Business (1/semaine).'
        };
    }
    if (promoQuota.remaining <= 0) {
        return {
            success: false,
            message: promoQuota.limitReachedMessage
        };
    }
    // Activation de la promotion sur le produit pour 7 jours
    const promotedUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const { error: prodErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('products').update({
        is_promoted: true,
        promoted_until: promotedUntil
    }).eq('id', productId).eq('seller_id', user.id);
    if (prodErr) throw new Error(`Impossible d'activer la promotion : ${prodErr.message}`);
    // Mise à jour du compteur sur le profil
    const newUsed = (Number(promoQuota.used) || 0) + 1;
    await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
        promotions_used_this_period: newUsed,
        promotions_period_start: new Date().toISOString()
    }).eq('id', user.id);
    return {
        success: true,
        message: 'Votre produit est maintenant mis en avant pour 7 jours ! 🔥',
        promoted_until: promotedUntil
    };
}
async function checkAndReserveOrderQuota({ sellerId, buyerPhone, buyerPavillon = '', buyerChambre = '', buyerId = null }) {
    if (!__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FEATURE_FLAGS"].QUOTAS_ENABLED) {
        return {
            allowed: true,
            isSameRoom: false
        };
    }
    if (!sellerId) {
        throw new Error('Identifiant vendeur requis pour le contrôle des quotas.');
    }
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('check_and_reserve_order_quota', {
            p_seller_id: sellerId,
            p_buyer_phone: buyerPhone || '',
            p_buyer_pavillon: buyerPavillon || '',
            p_buyer_chambre: buyerChambre || '',
            p_buyer_id: buyerId || null
        });
        if (error) {
            // Repli gracieux si la fonction RPC n'est pas encore déployée
            if (error.message?.includes('function') && error.message?.includes('does not exist')) {
                console.warn('[QuotaService] RPC check_and_reserve_order_quota absente, repli client autorisé.');
                return {
                    allowed: true,
                    isSameRoom: false
                };
            }
            throw new Error(error.message);
        }
        if (data && data.allowed === false) {
            const err = new Error(data.message || 'Ce vendeur est momentanément indisponible.');
            err.code = data.error_code;
            err.sellerMessage = data.seller_message;
            throw err;
        }
        return {
            allowed: true,
            isSameRoom: Boolean(data?.is_same_room),
            sellerPack: data?.seller_pack
        };
    } catch (err) {
        if (err.code || err.sellerMessage) {
            throw err;
        }
        console.warn('[QuotaService] Erreur RPC contrôle quota, continuation prudente:', err);
        return {
            allowed: true,
            isSameRoom: false
        };
    }
}
async function confirmOrderReceiptByBuyer({ orderId, phone = '' }) {
    if (!orderId) throw new Error('Identifiant de commande manquant.');
    const rawOrderId = String(orderId).trim();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawOrderId);
    let resolvedUuid = isUuid ? rawOrderId : null;
    try {
        if (!resolvedUuid) {
            const { data: refRow } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').select('id').eq('reference', rawOrderId).limit(1).maybeSingle();
            if (refRow?.id) {
                resolvedUuid = refRow.id;
            }
        }
        if (resolvedUuid) {
            const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('confirm_order_received_by_buyer', {
                p_order_id: resolvedUuid,
                p_phone: phone || ''
            });
            if (!error && data) {
                if (!data.success) throw new Error(data.message || 'Échec de la confirmation.');
                return data;
            }
        }
        // Repli direct si la RPC n'est pas encore créée
        const filterCol = resolvedUuid ? 'id' : 'reference';
        const filterVal = resolvedUuid || rawOrderId;
        const { error: updErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').update({
            buyer_confirmed_at: new Date().toISOString()
        }).eq(filterCol, filterVal);
        if (updErr) throw updErr;
        return {
            success: true,
            message: 'Réception confirmée avec succès !'
        };
    } catch (err) {
        console.error('[QuotaService] Erreur confirmation réception:', err);
        throw err;
    }
}
const __TURBOPACK__default__export__ = {
    FEATURE_FLAGS: __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["FEATURE_FLAGS"],
    getSellerQuotaConsumption,
    checkAndReserveOrderQuota,
    confirmOrderReceiptByBuyer,
    getDakarMonthStartDate,
    getDakarNextMonthResetDate
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/services/review-service.js [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "fetchSellerReviews",
    ()=>fetchSellerReviews,
    "getSellerRatingStats",
    ()=>getSellerRatingStats,
    "submitReview",
    ()=>submitReview
]);
/**
 * Service de Gestion des Avis et Évaluations Clients
 * Gère la récupération, le calcul des moyennes/statistiques et le dépôt d'avis.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/supabase.js [app-client] (ecmascript)");
;
async function fetchSellerReviews(sellerId) {
    if (!sellerId) return [];
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('reviews').select('id, rating, comment, created_at, order_id, buyer_id, buyer:buyer_id(prenom, nom)').eq('seller_id', sellerId).order('created_at', {
            ascending: false
        });
        if (error) {
            console.warn('[ReviewService] Erreur récupération avis:', error);
            return [];
        }
        const rawList = data || [];
        return rawList.map((rev)=>{
            let extractedName = null;
            let displayComment = rev.comment || '';
            const match = displayComment.match(/^\[(?:Avis de )?([^\]]+)\]\s*:?\s*(.*)$/s);
            if (match) {
                extractedName = match[1].trim();
                displayComment = match[2].trim();
            }
            return {
                ...rev,
                comment: displayComment,
                buyer_name: extractedName || (rev.buyer ? `${rev.buyer.prenom || ''} ${rev.buyer.nom || ''}`.trim() : null)
            };
        });
    } catch (err) {
        console.error('[ReviewService] Exception récupération avis:', err);
        return [];
    }
}
/**
 * Vérifie si une chaîne est un UUID v4 valide.
 * @param {*} val
 * @returns {boolean}
 */ function isValidUUID(val) {
    if (!val || typeof val !== 'string') return false;
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim());
}
function getSellerRatingStats(reviews = []) {
    const list = Array.isArray(reviews) ? reviews : [];
    const totalReviews = list.length;
    const distribution = {
        5: 0,
        4: 0,
        3: 0,
        2: 0,
        1: 0
    };
    if (totalReviews === 0) {
        return {
            avgRating: 5.0,
            totalReviews: 0,
            distribution,
            recommendationRate: 100
        };
    }
    let sum = 0;
    let positiveCount = 0;
    list.forEach((rev)=>{
        const rating = Math.max(1, Math.min(5, Math.round(Number(rev.rating) || 5)));
        distribution[rating] = (distribution[rating] || 0) + 1;
        sum += rating;
        if (rating >= 4) positiveCount += 1;
    });
    const avg = sum / totalReviews;
    const recommendationRate = Math.round(positiveCount / totalReviews * 100);
    return {
        avgRating: Number(avg.toFixed(1)),
        totalReviews,
        distribution,
        recommendationRate
    };
}
async function submitReview({ sellerId, orderId = null, rating, comment = '', buyerName = '' }) {
    if (!sellerId) {
        throw new Error('Identifiant marchand requis pour déposer un avis.');
    }
    const note = Math.max(1, Math.min(5, parseInt(rating, 10) || 5));
    const cleanComment = (comment || '').trim();
    const cleanBuyerName = (buyerName || '').trim();
    // Construction du commentaire final avec attribution du nom de l'étudiant si invité
    let finalComment = cleanComment;
    if (cleanBuyerName && !finalComment.includes(`[Avis de ${cleanBuyerName}]`)) {
        finalComment = finalComment ? `[Avis de ${cleanBuyerName}] : ${finalComment}` : `[Avis de ${cleanBuyerName}]`;
    }
    // Sécurisation stricte de l'orderId (PostgreSQL exige un format UUID valide)
    // Si orderId est une référence de commande (ex: 'CMD-20261011-1234'), on l'annule pour éviter l'erreur 22P02
    const cleanOrderId = isValidUUID(orderId) ? orderId.trim() : null;
    let buyerId = null;
    try {
        const { data: authData } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getUser();
        if (authData?.user) {
            buyerId = authData.user.id;
        }
    } catch  {
        buyerId = null;
    }
    const payload = {
        seller_id: sellerId,
        order_id: cleanOrderId,
        buyer_id: buyerId,
        rating: note,
        comment: finalComment
    };
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('reviews').insert([
            payload
        ]).select('id, rating, comment, created_at, order_id, buyer_id');
        if (error) {
            // Repli sans .select() si RLS bloque la lecture du retour
            console.warn('[ReviewService] Avertissement insertion avis avec select:', error.message);
            const { error: insertErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('reviews').insert([
                payload
            ]);
            if (insertErr) {
                throw new Error(`Impossible d'enregistrer votre avis: ${insertErr.message}`);
            }
            return {
                id: 'rev_' + Date.now(),
                ...payload,
                created_at: new Date().toISOString(),
                buyer_name: cleanBuyerName || null
            };
        }
        const inserted = data && data[0] || {
            ...payload,
            id: 'rev_' + Date.now()
        };
        return {
            ...inserted,
            buyer_name: cleanBuyerName || null
        };
    } catch (err) {
        console.error('[ReviewService] Erreur insertion avis:', err);
        throw err;
    }
}
const __TURBOPACK__default__export__ = {
    fetchSellerReviews,
    getSellerRatingStats,
    submitReview
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/services/seller-service.js [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "PENDING_SELLERS_KEY",
    ()=>PENDING_SELLERS_KEY,
    "changeSellerPassword",
    ()=>changeSellerPassword,
    "confirmSubscriptionPayment",
    ()=>confirmSubscriptionPayment,
    "default",
    ()=>__TURBOPACK__default__export__,
    "fetchSellerPendingPayments",
    ()=>fetchSellerPendingPayments,
    "getCurrentSeller",
    ()=>getCurrentSeller,
    "getPendingSellersCache",
    ()=>getPendingSellersCache,
    "getSellerDashboardData",
    ()=>getSellerDashboardData,
    "getSellerSubscription",
    ()=>getSellerSubscription,
    "initiateSubscriptionPayment",
    ()=>initiateSubscriptionPayment,
    "loginSeller",
    ()=>loginSeller,
    "logoutSeller",
    ()=>logoutSeller,
    "registerPendingSubscriptionReturn",
    ()=>registerPendingSubscriptionReturn,
    "registerSeller",
    ()=>registerSeller,
    "removePendingSellerCache",
    ()=>removePendingSellerCache,
    "removeSellerLogo",
    ()=>removeSellerLogo,
    "resendSellerOtp",
    ()=>resendSellerOtp,
    "savePendingSellerCache",
    ()=>savePendingSellerCache,
    "submitSubscriptionPaymentProof",
    ()=>submitSubscriptionPaymentProof,
    "toggleShopStatus",
    ()=>toggleShopStatus,
    "updateOrderStatus",
    ()=>updateOrderStatus,
    "updateSellerProfile",
    ()=>updateSellerProfile,
    "uploadSellerLogo",
    ()=>uploadSellerLogo,
    "verifySellerOtp",
    ()=>verifySellerOtp
]);
/**
 * Service de gestion du compte et des activités vendeur (Back-Office Marchand).
 * Gère l'authentification stricte avec rôle 'vendeur_pending' pour validation administrative,
 * le tableau de bord KPI, la bascule de disponibilité boutique et le cycle de vie des commandes.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/supabase.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$security$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/utils/security.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$image$2d$compressor$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/utils/image-compressor.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$storage$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/storage-service.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$support$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/config/support.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/config/subscription.js [app-client] (ecmascript)");
;
;
;
;
;
;
const PENDING_SELLERS_KEY = 'campus_market_pending_sellers_cache';
function getPendingSellersCache() {
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(PENDING_SELLERS_KEY);
            return raw ? JSON.parse(raw) : [];
        }
    } catch  {}
    return [];
}
function savePendingSellerCache(seller) {
    if (!seller || !seller.id) return;
    try {
        if (typeof localStorage !== 'undefined') {
            const list = getPendingSellersCache();
            const idx = list.findIndex((s)=>s.id === seller.id || s.email && s.email === seller.email);
            if (idx >= 0) {
                list[idx] = {
                    ...list[idx],
                    ...seller
                };
            } else {
                list.unshift(seller);
            }
            localStorage.setItem(PENDING_SELLERS_KEY, JSON.stringify(list));
        }
    } catch  {}
}
function removePendingSellerCache(sellerId) {
    if (!sellerId) return;
    try {
        if (typeof localStorage !== 'undefined') {
            const list = getPendingSellersCache().filter((s)=>s.id !== sellerId);
            localStorage.setItem(PENDING_SELLERS_KEY, JSON.stringify(list));
        }
    } catch  {}
}
async function registerSeller({ email, password, prenom, nom, telephone, shopName, category, pavillon = '', chambre = '', plan = 'decouverte' }) {
    if (!email || !password || !prenom || !nom || !telephone) {
        throw new Error('Veuillez renseigner tous les champs obligatoires.');
    }
    if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$security$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["isUniversityEmail"])(email)) {
        throw new Error("L'adresse email doit obligatoirement se terminer par @univ-thies.sn");
    }
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$security$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["assertStrongPassword"])(password);
    const cleanEmail = email.trim().toLowerCase();
    const finalShopName = shopName && shopName.trim() || `${prenom} Shop`;
    const finalCategory = category || 'autres';
    const finalPavillon = pavillon && String(pavillon).trim() || '';
    const finalChambre = chambre && String(chambre).trim() || '';
    const validPlan = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"][plan] ? plan : 'decouverte';
    const maxProducts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getMaxProductsForPlan"])(validPlan);
    const nowIso = new Date().toISOString();
    // 1. Envoi du code OTP via signInWithOtp (Supabase Auth déclenche l'envoi du code à 6 chiffres via Brevo SMTP)
    const { data: otpData, error: otpError } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signInWithOtp({
        email: cleanEmail,
        options: {
            shouldCreateUser: true,
            data: {
                prenom,
                nom,
                telephone,
                shop_name: finalShopName,
                shop_category: finalCategory,
                pavillon: finalPavillon,
                chambre: finalChambre,
                subscription_plan: validPlan,
                max_products: maxProducts,
                subscription_status: 'decouverte',
                trial_started_at: null,
                trial_ends_at: null,
                role: 'vendeur_pending'
            }
        }
    });
    if (otpError) {
        if (otpError.message && (otpError.message.includes('rate limit') || otpError.code === 'over_email_send_rate_limit')) {
            throw new Error(`Trop de demandes récentes. Veuillez patienter 60 secondes avant de redemander un code, ou contacter l'assistance au ${__TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$support$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUPPORT_CONFIG"].phoneDisplay}.`);
        }
        throw new Error(otpError.message || "Erreur lors de l'envoi du code de confirmation.");
    }
    return {
        email: cleanEmail,
        status: 'otp_sent'
    };
}
async function verifySellerOtp({ email, token, password = null, registrationData = null }) {
    if (!email || !token) {
        throw new Error('Email et code de confirmation requis.');
    }
    const cleanEmail = email.trim().toLowerCase();
    const cleanToken = token.trim().replace(/\s+/g, '');
    if (cleanToken.length !== 6 || !/^\d{6}$/.test(cleanToken)) {
        throw new Error('Le code de confirmation doit comporter exactement 6 chiffres.');
    }
    // 1. Validation de l'OTP auprès de Supabase Auth
    // signInWithOtp utilise le type 'email' pour la vérification du code à 6 chiffres
    let authUser = null;
    let authSession = null;
    const { data: verifyData, error: verifyError } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: 'email'
    });
    if (!verifyError && verifyData?.user) {
        authUser = verifyData.user;
        authSession = verifyData.session;
    } else {
        // Repli sur type 'signup' si configuré ainsi
        const { data: retryData, error: retryError } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.verifyOtp({
            email: cleanEmail,
            token: cleanToken,
            type: 'signup'
        });
        if (!retryError && retryData?.user) {
            authUser = retryData.user;
            authSession = retryData.session;
        } else {
            const errMsg = verifyError && verifyError.message || retryError && retryError.message || '';
            if (errMsg.toLowerCase().includes('expired')) {
                throw new Error("Ce code de confirmation a expiré. Veuillez cliquer sur 'Renvoyer un nouveau code'.");
            }
            throw new Error("Code de confirmation incorrect. Veuillez vérifier les 6 chiffres reçus par email.");
        }
    }
    if (!authUser) {
        throw new Error("Échec de confirmation de l'adresse email.");
    }
    // 2. Définition du mot de passe pour permettre les futures connexions par mot de passe
    if (password) {
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$security$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["assertStrongPassword"])(password);
        try {
            await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.updateUser({
                password
            });
        } catch (pwdErr) {
            console.warn('[SellerService] Définition du mot de passe:', pwdErr?.message || pwdErr);
        }
    }
    // 3. Auto-approbation immédiate : Passage au rôle 'vendeur' avec Pack Découverte permanent
    const nowIso = new Date().toISOString();
    const userMeta = authUser.user_metadata || {};
    const finalShopName = registrationData?.shopName || userMeta.shop_name || `${registrationData?.prenom || userMeta.prenom || ''} Shop`;
    const finalCategory = registrationData?.category || userMeta.shop_category || 'autres';
    const validPlan = registrationData?.plan || userMeta.subscription_plan || 'decouverte';
    const maxProducts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getMaxProductsForPlan"])(validPlan);
    const profilePayload = {
        id: authUser.id,
        prenom: registrationData?.prenom || userMeta.prenom || '',
        nom: registrationData?.nom || userMeta.nom || '',
        telephone: registrationData?.telephone || userMeta.telephone || '',
        email: cleanEmail,
        shop_name: finalShopName,
        shop_category: finalCategory,
        pavillon: registrationData?.pavillon || userMeta.pavillon || '',
        chambre: registrationData?.chambre || userMeta.chambre || '',
        subscription_plan: validPlan,
        max_products: maxProducts,
        subscription_status: validPlan === 'decouverte' ? 'decouverte' : 'active',
        trial_started_at: null,
        trial_ends_at: null,
        role: 'vendeur',
        is_open: true,
        updated_at: nowIso
    };
    let updatedProfile = null;
    try {
        const { data: profData, error: profErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').upsert(profilePayload, {
            onConflict: 'id'
        }).select().single();
        if (!profErr && profData) {
            updatedProfile = profData;
        } else {
            // Repli sur colonnes de base si les nouvelles colonnes ne sont pas encore migrées
            const basePayload = {
                id: authUser.id,
                prenom: profilePayload.prenom,
                nom: profilePayload.nom,
                telephone: profilePayload.telephone,
                pavillon: profilePayload.pavillon,
                chambre: profilePayload.chambre,
                role: 'vendeur',
                is_open: true
            };
            const { data: fallbackData } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').upsert(basePayload, {
                onConflict: 'id'
            }).select().single();
            updatedProfile = fallbackData || {
                ...profilePayload,
                role: 'vendeur'
            };
        }
    } catch (dbErr) {
        console.warn('[SellerService] Avertissement update profil OTP:', dbErr);
        updatedProfile = {
            ...profilePayload,
            role: 'vendeur'
        };
    }
    // Nettoyer la candidature du cache en attente
    removePendingSellerCache(authUser.id);
    return {
        user: authUser,
        profile: updatedProfile,
        session: authSession,
        status: 'approved'
    };
}
async function resendSellerOtp(email) {
    if (!email) throw new Error('Adresse email requise.');
    const cleanEmail = email.trim().toLowerCase();
    // L'inscription vendeur repose sur le flux OTP signInWithOtp (modèle Magic Link / OTP Brevo)
    const { data: otpData, error: otpError } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signInWithOtp({
        email: cleanEmail,
        options: {
            shouldCreateUser: true
        }
    });
    if (otpError) {
        if (otpError.message && (otpError.message.includes('rate limit') || otpError.code === 'over_email_send_rate_limit')) {
            throw new Error("Trop de demandes récentes. Veuillez patienter 60 secondes avant de demander un nouveau code.");
        }
        throw new Error(otpError.message || "Impossible de renvoyer le code pour le moment.");
    }
    return true;
}
async function loginSeller({ email, password }) {
    if (!email || !password) {
        throw new Error('Veuillez saisir votre email et mot de passe.');
    }
    const cleanEmail = email.trim().toLowerCase();
    const { data: authData, error: authError } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signInWithPassword({
        email: cleanEmail,
        password
    });
    if (authError) {
        if (authError.message && authError.message.toLowerCase().includes('email not confirmed')) {
            try {
                await resendSellerOtp(cleanEmail);
            } catch  {}
            return {
                status: 'needs_confirmation',
                email: cleanEmail
            };
        }
        throw new Error('Identifiants incorrects ou compte inexistant.');
    }
    const user = authData.user;
    const { data: profile, error: profileError } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (profileError || !profile) {
        throw new Error('Profil vendeur introuvable.');
    }
    const mustChangePassword = profile.must_change_password === true;
    if (mustChangePassword) {
        profile.must_change_password = true;
    }
    if (profile.role === 'vendeur_pending') {
        return {
            status: 'pending',
            user,
            profile,
            mustChangePassword
        };
    }
    if (profile.role === 'vendeur_desactive' || profile.role === 'amicale_suspendue' || profile.role === 'suspendu' || profile.is_suspended === true) {
        return {
            status: 'suspended',
            user,
            profile,
            mustChangePassword
        };
    }
    if (profile.role === 'amicale') {
        throw new Error("Ce compte est dédié à une amicale étudiante. Connectez-vous depuis l'Espace Amicale.");
    }
    if (profile.role === 'vendeur' || profile.role === 'superadmin') {
        return {
            status: 'approved',
            user,
            profile,
            mustChangePassword
        };
    }
    throw new Error("Ce compte n'a pas encore demandé le statut de vendeur. Veuillez postuler.");
}
async function getCurrentSeller() {
    try {
        let { data: { session }, error: sessionErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getSession();
        // Si aucune session n'existe, ne pas forcer de refreshSession (évite les erreurs 400 chez les visiteurs)
        // Ne tenter le rafraîchissement QUE si un token de rafraîchissement est explicitement présent mais que l'utilisateur est manquant
        if (!session?.user && session?.refresh_token) {
            try {
                const { data: refreshData, error: refreshErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.refreshSession();
                if (refreshData?.session?.user) {
                    session = refreshData.session;
                } else if (refreshErr) {
                    // Token révoqué ou expiré (ex: HTTP 400 invalid_grant)
                    // Purger immédiatement la session locale pour éliminer les boucles d'erreur
                    await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signOut({
                        scope: 'local'
                    }).catch(()=>{});
                    if (typeof localStorage !== 'undefined') {
                        try {
                            localStorage.removeItem('campus_market_cached_seller');
                        } catch  {}
                    }
                    return null;
                }
            } catch  {
                return null;
            }
        }
        if (!session?.user) return null;
        let profile = null;
        try {
            const { data } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('*').eq('id', session.user.id).maybeSingle();
            profile = data;
        } catch (fetchErr) {
            console.warn('[SellerService] Impossible de récupérer le profil distant:', fetchErr);
        }
        // Repli gracieux sur le profil en cache local si le réseau est lent ou inaccessible
        if (!profile && typeof localStorage !== 'undefined') {
            try {
                const cachedRaw = localStorage.getItem('campus_market_cached_seller');
                if (cachedRaw) {
                    const parsed = JSON.parse(cachedRaw);
                    if (parsed && parsed.id === session.user.id) {
                        profile = parsed;
                    }
                }
            } catch  {}
        }
        // Auto-réparation résiliente : Si l'utilisateur est authentifié et possède déjà des produits au catalogue,
        // reconstituer son profil vendeur afin qu'il ne soit pas bloqué ou déconnecté.
        if (!profile) {
            try {
                const { count } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('products').select('id', {
                    count: 'exact',
                    head: true
                }).eq('seller_id', session.user.id);
                if (count && count > 0) {
                    console.log('[SellerService] Vendeur détecté via catalogue existant:', session.user.id);
                    profile = {
                        id: session.user.id,
                        prenom: session.user.user_metadata?.prenom || 'Vendeur',
                        nom: session.user.user_metadata?.nom || 'UIDT',
                        email: session.user.email,
                        role: 'vendeur',
                        subscription_plan: session.user.user_metadata?.subscription_plan || 'decouverte',
                        max_products: 10,
                        is_open: true,
                        created_at: session.user.created_at || new Date().toISOString()
                    };
                    // Tenter de persister ce profil en base pour réparer définitivement
                    __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').upsert(profile, {
                        onConflict: 'id'
                    }).then(()=>{}).catch(()=>{});
                }
            } catch (orphanErr) {
                console.warn('[SellerService] Vérification catalogue orphelin échouée:', orphanErr);
            }
        }
        if (profile) {
            profile.subscription_plan = profile.subscription_plan || session.user.user_metadata?.subscription_plan || 'decouverte';
            profile.shop_name = profile.shop_name || session.user.user_metadata?.shop_name || `${profile.prenom || 'Boutique'} Shop`;
            profile.shop_category = profile.shop_category || session.user.user_metadata?.shop_category || 'autres';
            profile.email = profile.email || session.user.email;
            profile.must_change_password = Boolean(profile.must_change_password);
            // Calcul dynamique de l'état de l'abonnement (Découverte permanent si aucun abonnement payant actif)
            const subCalc = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["computeSubscriptionStatus"])(profile);
            profile.subscription_status = subCalc.status;
            profile.max_products = subCalc.maxProducts || Number(profile.max_products) || (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getMaxProductsForPlan"])(profile.subscription_plan);
            profile.subscription_expires_at = subCalc.expiresAt ? subCalc.expiresAt.toISOString() : null;
            profile._subscription = subCalc;
        }
        if (profile && (profile.role === 'vendeur' || profile.role === 'vendeur_pending' || profile.role === 'vendeur_desactive' || profile.role === 'suspendu' || profile.role === 'superadmin' || profile.is_suspended === true)) {
            return {
                user: session.user,
                profile
            };
        }
        return null;
    } catch (err) {
        console.warn('[SellerService] Erreur getCurrentSeller:', err);
        return null;
    }
}
async function logoutSeller() {
    await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.signOut();
}
async function getSellerDashboardData(sellerId) {
    if (!sellerId) throw new Error('ID vendeur requis.');
    try {
        // 1. Profil vendeur (statut boutique) avec repli gracieux sans lever d'exception si 0 ligne
        let profile = null;
        try {
            const { data } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('*').eq('id', sellerId).maybeSingle();
            profile = data;
        } catch (profErr) {
            console.warn('[SellerService] Erreur lecture profil distant pour dashboard:', profErr);
        }
        // Profil actif par défaut si le profil distant est manquant (ex: compte orphelin en cours de migration)
        const activeProfile = profile || {
            id: sellerId,
            prenom: 'Vendeur',
            nom: 'UIDT',
            role: 'vendeur',
            subscription_plan: 'decouverte',
            max_products: 10,
            is_open: true
        };
        // 2. Commandes associées (avec repli gracieux sans jointure si le cache PostgREST diffère)
        let ordersList = [];
        try {
            const { data: ordersWithProd, error: joinErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').select('*, product:product_id(title, icon, image_url)').eq('seller_id', sellerId).order('created_at', {
                ascending: false
            });
            if (!joinErr && ordersWithProd) {
                ordersList = ordersWithProd;
            } else {
                throw joinErr;
            }
        } catch (joinError) {
            console.warn('[SellerService] Repli sur requête orders simple:', joinError?.message || joinError);
            const { data: rawOrders, error: rawOrdersErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').select('*').eq('seller_id', sellerId).order('created_at', {
                ascending: false
            });
            if (rawOrdersErr) throw rawOrdersErr;
            ordersList = rawOrders || [];
        }
        // 3. Produits du vendeur avec détails complets pour l'aperçu du Dashboard
        let productsList = [];
        try {
            const { data: products, error: prodsErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('products').select('id, title, price, stock, is_active, quota_status, image_url, images, created_at, category').eq('seller_id', sellerId).order('created_at', {
                ascending: false
            });
            if (!prodsErr && products) {
                productsList = products;
            }
        } catch (prodErr) {
            console.warn('[SellerService] Erreur récupération produits vendeur:', prodErr);
        }
        // Calculs des KPIs réels (AUCUNE valeur factice)
        const deliveredOrders = ordersList.filter((o)=>o.status === 'delivered');
        const totalRevenue = deliveredOrders.reduce((acc, curr)=>acc + (Number(curr.price) || 0), 0);
        const pendingOrders = ordersList.filter((o)=>o.status === 'pending' || o.status === 'processing' || o.status === 'confirmed');
        const activeProducts = productsList.filter((p)=>p.stock !== 0 && p.is_active !== false);
        const subCalc = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["computeSubscriptionStatus"])(activeProfile);
        const maxAllowed = subCalc.maxProducts || Number(activeProfile?.max_products) || (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getMaxProductsForPlan"])(activeProfile?.subscription_plan);
        return {
            profile: activeProfile,
            isOpen: ("TURBOPACK compile-time truthy", 1) ? activeProfile.is_open !== false : "TURBOPACK unreachable",
            totalRevenue,
            deliveredCount: deliveredOrders.length,
            pendingCount: pendingOrders.length,
            totalProductsCount: productsList.length,
            activeProductsCount: activeProducts.length,
            maxAllowed,
            recentOrders: ordersList.slice(0, 20),
            recentProducts: productsList.slice(0, 10),
            allProducts: productsList
        };
    } catch (err) {
        console.error('[SellerService] Erreur chargement dashboard:', err);
        throw err;
    }
}
async function toggleShopStatus(sellerId, isOpen) {
    const { error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
        is_open: Boolean(isOpen)
    }).eq('id', sellerId);
    if (error) {
        throw new Error(`Impossible de modifier le statut de la boutique: ${error.message}`);
    }
    return Boolean(isOpen);
}
async function updateOrderStatus(orderId, nextStatus) {
    const validStatuses = [
        'pending',
        'confirmed',
        'processing',
        'shipped',
        'delivered',
        'cancelled'
    ];
    if (!validStatuses.includes(nextStatus)) {
        throw new Error(`Statut de commande invalide: ${nextStatus}`);
    }
    const updatePayload = {
        status: nextStatus
    };
    if (nextStatus === 'cancelled') {
        updatePayload.cancelled_by = 'seller';
    }
    let { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').update(updatePayload).eq('id', orderId).select().single();
    if (error) {
        // Fallback gracieux si la colonne cancelled_by n'existe pas encore en base distante
        if (error.message?.includes('cancelled_by') || error.code === '42703') {
            const fallbackRes = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('orders').update({
                status: nextStatus
            }).eq('id', orderId).select().single();
            if (fallbackRes.error) {
                throw new Error(`Échec de mise à jour du statut: ${fallbackRes.error.message}`);
            }
            return fallbackRes.data;
        }
        throw new Error(`Échec de mise à jour du statut: ${error.message}`);
    }
    return data;
}
function getSellerSubscription(profile) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["computeSubscriptionStatus"])(profile);
}
async function initiateSubscriptionPayment({ sellerId, plan, operator, sellerEmail, sellerName }) {
    if (!sellerId) throw new Error('ID vendeur manquant.');
    if (plan === 'decouverte' || __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"][plan] && __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"][plan].price <= 0) {
        throw new Error('Le pack Découverte est entièrement gratuit et ne nécessite aucun paiement.');
    }
    const validPlan = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"][plan] && __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"][plan].price > 0 ? plan : 'starter';
    const validOperator = operator === 'om' ? 'om' : 'wave';
    const origin = ("TURBOPACK compile-time truthy", 1) ? window.location.origin : "TURBOPACK unreachable";
    let accessToken = null;
    try {
        const { data: { session } } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getSession();
        accessToken = session?.access_token || null;
    } catch  {}
    const response = await fetch('/api/create-subscription-checkout', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...accessToken ? {
                'Authorization': `Bearer ${accessToken}`
            } : {}
        },
        body: JSON.stringify({
            sellerId,
            plan: validPlan,
            operator: validOperator,
            sellerEmail,
            sellerName,
            origin
        })
    });
    if (!response.ok) {
        const errorData = await response.json().catch(()=>({}));
        throw new Error(errorData.error || 'Erreur lors de l\'initialisation du paiement.');
    }
    return await response.json();
}
async function confirmSubscriptionPayment({ sessionId, sellerId, plan, operator }) {
    if (!sessionId) throw new Error('Informations de confirmation incomplètes : session_id manquant.');
    let targetSellerId = sellerId;
    if (!targetSellerId) {
        try {
            const { data: { session } } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getSession();
            targetSellerId = session?.user?.id;
        } catch  {}
    }
    if (!targetSellerId) {
        throw new Error('Identifiant vendeur manquant pour la confirmation.');
    }
    const validPlan = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"][plan] ? plan : 'starter';
    const validOperator = operator === 'om' ? 'om' : 'wave';
    // 1. Appel du point d'API de vérification réelle
    let verifyToken = null;
    try {
        const { data: { session } } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getSession();
        verifyToken = session?.access_token || null;
    } catch  {}
    const verifyRes = await fetch('/api/verify-payment', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...verifyToken ? {
                'Authorization': `Bearer ${verifyToken}`
            } : {}
        },
        body: JSON.stringify({
            sessionId,
            sellerId: targetSellerId,
            plan: validPlan,
            operator: validOperator
        })
    });
    if (!verifyRes.ok) {
        const errJson = await verifyRes.json().catch(()=>({}));
        throw new Error(errJson.error || 'Paiement non confirmé par la passerelle de règlement.');
    }
    const verification = await verifyRes.json();
    // 2. Récupération du profil mis à jour depuis Supabase
    let updatedProfile = null;
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').select('*').eq('id', sellerId).single();
        if (!error && data) {
            updatedProfile = data;
        }
    } catch (dbErr) {
        console.warn('[SellerService] Exception lecture profil mis à jour:', dbErr);
    }
    // 3. Mettre à jour le cache local du profil
    if (typeof localStorage !== 'undefined' && updatedProfile) {
        try {
            localStorage.setItem('campus_market_cached_seller', JSON.stringify(updatedProfile));
        } catch  {}
    }
    return {
        success: true,
        profile: updatedProfile || {
            id: sellerId,
            subscription_status: 'active',
            subscription_plan: validPlan
        },
        verification
    };
}
async function submitSubscriptionPaymentProof({ sellerId, plan, operator, transactionRef, phone }) {
    if (!sellerId) throw new Error('ID vendeur manquant.');
    if (!transactionRef || !transactionRef.trim()) {
        throw new Error('Veuillez renseigner votre référence de paiement ou numéro payeur.');
    }
    const validPlan = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"][plan] ? plan : 'starter';
    const validOperator = operator === 'om' ? 'om' : 'wave';
    const planObj = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"][validPlan];
    // 1. Tenter via la procédure stockée RPC sécurisée
    let rpcDone = false;
    let paymentId = null;
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('submit_subscription_payment', {
            p_plan: validPlan,
            p_operator: validOperator,
            p_transaction_ref: transactionRef.trim(),
            p_phone: (phone || '').trim()
        });
        if (!error && data) {
            paymentId = data;
            rpcDone = true;
        }
    } catch  {}
    // 2. Repli direct par insertion dans seller_payments
    if (!rpcDone) {
        const { data: inserted, error: insErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('seller_payments').insert({
            seller_id: sellerId,
            amount: planObj.price,
            currency: 'XOF',
            plan: validPlan,
            operator: validOperator,
            provider: 'saspay',
            provider_session_id: transactionRef.trim(),
            status: 'pending',
            metadata: {
                transaction_ref: transactionRef.trim(),
                payer_phone: (phone || '').trim(),
                submitted_at: new Date().toISOString()
            }
        }).select('id').single();
        if (insErr) {
            throw new Error(`Échec de transmission de la preuve : ${insErr.message}`);
        }
        paymentId = inserted?.id;
    }
    return {
        success: true,
        paymentId,
        status: 'pending',
        message: 'Preuve de paiement transmise avec succès à l\'administration pour validation.'
    };
}
async function registerPendingSubscriptionReturn({ sellerId, plan = 'starter', operator = 'wave', sessionId = null, amount = null, transactionRef = null } = {}) {
    let targetSellerId = sellerId;
    if (!targetSellerId) {
        try {
            const { data: { session } } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getSession();
            targetSellerId = session?.user?.id;
        } catch  {}
    }
    if (!targetSellerId) {
        console.warn('[SellerService] registerPendingSubscriptionReturn: ID vendeur introuvable.');
        return {
            success: false,
            error: 'Identifiant vendeur introuvable.'
        };
    }
    let cleanPlan = String(plan || '').trim().toLowerCase();
    if (cleanPlan === 'pro' || cleanPlan === 'business' || cleanPlan === 'pack_business' || cleanPlan === '2000') {
        cleanPlan = 'pro';
    } else {
        cleanPlan = 'starter';
    }
    const planConfig = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"][cleanPlan] || __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$config$2f$subscription$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["SUBSCRIPTION_PLANS"].starter;
    const validOperator = operator === 'om' ? 'om' : 'wave';
    const finalAmount = amount || planConfig.price;
    const finalSessionId = sessionId || transactionRef || `saspay_return_${Date.now()}`;
    try {
        // 1. Vérifier si un enregistrement existe déjà pour cette session
        let existingPayment = null;
        if (sessionId) {
            const { data } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('seller_payments').select('id, status, metadata').eq('provider_session_id', sessionId).maybeSingle();
            existingPayment = data;
        }
        if (existingPayment) {
            if (existingPayment.status === 'pending') {
                await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('seller_payments').update({
                    metadata: {
                        ...existingPayment.metadata || {},
                        last_return_at: new Date().toISOString(),
                        return_flow: true
                    },
                    updated_at: new Date().toISOString()
                }).eq('id', existingPayment.id);
            }
            return {
                success: true,
                paymentId: existingPayment.id,
                status: existingPayment.status
            };
        }
        // 2. Insérer une nouvelle trace en attente de validation SuperAdmin
        const { data: inserted, error: insErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('seller_payments').insert({
            seller_id: targetSellerId,
            amount: finalAmount,
            currency: 'XOF',
            plan: cleanPlan,
            operator: validOperator,
            provider: 'saspay',
            provider_session_id: finalSessionId,
            status: 'pending',
            metadata: {
                transaction_ref: transactionRef || sessionId || '',
                return_flow: true,
                return_at: new Date().toISOString(),
                source: 'saspay_return_flow'
            }
        }).select('id').single();
        if (insErr) {
            console.warn('[SellerService] Note insertion seller_payments return:', insErr.message);
            return {
                success: false,
                error: insErr.message
            };
        }
        return {
            success: true,
            paymentId: inserted?.id,
            status: 'pending',
            message: 'Demande d\'adhésion / pack enregistrée avec succès.'
        };
    } catch (err) {
        console.warn('[SellerService] Erreur registerPendingSubscriptionReturn:', err);
        return {
            success: false,
            error: err.message
        };
    }
}
async function fetchSellerPendingPayments(sellerId) {
    if (!sellerId) return [];
    try {
        const { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('seller_payments').select('*').eq('seller_id', sellerId).eq('status', 'pending').order('created_at', {
            ascending: false
        });
        if (error) return [];
        return data || [];
    } catch  {
        return [];
    }
}
async function changeSellerPassword({ newPassword, confirmPassword }) {
    if (!newPassword || !confirmPassword) {
        throw new Error('Veuillez renseigner et confirmer votre nouveau mot de passe.');
    }
    if (newPassword !== confirmPassword) {
        throw new Error('Les deux mots de passe ne correspondent pas.');
    }
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$security$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["assertStrongPassword"])(newPassword);
    // 1. Mise à jour dans Supabase Auth
    const { data: updateData, error: updateError } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.updateUser({
        password: newPassword
    });
    if (updateError) {
        throw new Error(`Échec de mise à jour du mot de passe: ${updateError.message}`);
    }
    const userId = updateData?.user?.id;
    // 2. Lever l'obligation de changement de mot de passe via RPC sécurisée
    let rpcDone = false;
    try {
        const { error: rpcErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].rpc('complete_password_change');
        if (!rpcErr) {
            rpcDone = true;
        }
    } catch  {}
    // 3. Fallback direct sur la table profiles
    if (!rpcDone && userId) {
        try {
            await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update({
                must_change_password: false
            }).eq('id', userId);
        } catch  {}
    }
    // 4. Mettre à jour le cache local s'il existe
    if (typeof localStorage !== 'undefined') {
        try {
            const raw = localStorage.getItem('campus_market_cached_seller');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed) {
                    parsed.must_change_password = false;
                    localStorage.setItem('campus_market_cached_seller', JSON.stringify(parsed));
                }
            }
        } catch  {}
    }
    return {
        success: true
    };
}
async function uploadSellerLogo({ sellerId, file }) {
    if (!sellerId) throw new Error('Identifiant vendeur requis pour téléverser un logo.');
    if (!file) throw new Error('Fichier image requis pour le logo.');
    const avatarUrl = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$storage$2d$service$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["uploadMediaFile"])(file, {
        folder: sellerId,
        filename: 'avatar',
        maxWidth: 400,
        maxHeight: 400,
        quality: 0.8,
        context: 'avatar'
    });
    if (!avatarUrl) {
        throw new Error("Impossible d'obtenir l'URL publique du logo.");
    }
    // Mise à jour du profil en base
    await updateSellerProfile({
        sellerId,
        avatar_url: avatarUrl
    });
    return {
        avatar_url: avatarUrl
    };
}
async function removeSellerLogo(sellerId) {
    if (!sellerId) throw new Error('Identifiant vendeur requis.');
    await updateSellerProfile({
        sellerId,
        avatar_url: null
    });
    return true;
}
async function updateSellerProfile({ sellerId, prenom, nom, shopName, shopCategory, pavillon, chambre, isOpen, avatar_url }) {
    if (!sellerId) {
        throw new Error('Identifiant vendeur requis pour mettre à jour le profil.');
    }
    const payload = {};
    if (prenom !== undefined && String(prenom).trim()) payload.prenom = String(prenom).trim();
    if (nom !== undefined && String(nom).trim()) payload.nom = String(nom).trim();
    if (shopName !== undefined && String(shopName).trim()) payload.shop_name = String(shopName).trim();
    if (shopCategory !== undefined && String(shopCategory).trim()) payload.shop_category = String(shopCategory).trim();
    if (isOpen !== undefined) payload.is_open = !!isOpen;
    if (pavillon !== undefined) payload.pavillon = String(pavillon).trim();
    if (chambre !== undefined) payload.chambre = String(chambre).trim();
    if (avatar_url !== undefined) payload.avatar_url = avatar_url ? String(avatar_url).trim() : null;
    payload.updated_at = new Date().toISOString();
    // 1. Tentative de mise à jour complète en base
    let { data, error } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update(payload).eq('id', sellerId).select().single();
    // Repli gracieux si les colonnes pavillon, chambre ou avatar_url ne sont pas encore créées en base
    if (error && (error.message.includes('pavillon') || error.message.includes('chambre') || error.message.includes('avatar_url') || error.message.includes('column'))) {
        console.warn('[SellerService] Colonnes optionnelles non encore ajoutées en base, repli sans ces colonnes:', error.message);
        const fallbackPayload = {
            ...payload
        };
        delete fallbackPayload.pavillon;
        delete fallbackPayload.chambre;
        delete fallbackPayload.avatar_url;
        const { data: fbData, error: fbError } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].from('profiles').update(fallbackPayload).eq('id', sellerId).select().single();
        if (fbError) throw new Error(fbError.message);
        data = {
            ...fbData,
            pavillon: pavillon || '',
            chambre: chambre || '',
            avatar_url: avatar_url !== undefined ? avatar_url : fbData?.avatar_url
        };
    } else if (error) {
        throw new Error(error.message);
    }
    // 2. Mettre à jour le cache local
    if (typeof localStorage !== 'undefined') {
        try {
            const cached = localStorage.getItem('campus_market_cached_seller');
            if (cached) {
                const parsed = JSON.parse(cached);
                const updated = {
                    ...parsed,
                    ...data
                };
                localStorage.setItem('campus_market_cached_seller', JSON.stringify(updated));
            }
        } catch  {}
    }
    return data;
}
const __TURBOPACK__default__export__ = {
    registerSeller,
    verifySellerOtp,
    resendSellerOtp,
    loginSeller,
    getCurrentSeller,
    logoutSeller,
    getSellerDashboardData,
    toggleShopStatus,
    updateOrderStatus,
    getPendingSellersCache,
    savePendingSellerCache,
    removePendingSellerCache,
    getSellerSubscription,
    initiateSubscriptionPayment,
    confirmSubscriptionPayment,
    registerPendingSubscriptionReturn,
    submitSubscriptionPaymentProof,
    fetchSellerPendingPayments,
    changeSellerPassword,
    updateSellerProfile,
    uploadSellerLogo,
    removeSellerLogo
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/services/storage-service.js [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "uploadMediaFile",
    ()=>uploadMediaFile
]);
/**
 * Service de stockage unifié pour Campus Market.
 * Gère le téléversement d'images et bannières avec priorité Cloudflare R2 (Zéro frais d'egress)
 * et bascule transparente (fallback) sur Supabase Storage.
 */ var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/services/supabase.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$image$2d$compressor$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/src/utils/image-compressor.js [app-client] (ecmascript)");
;
;
const STORAGE_BUCKET_PRODUCTS = 'product-images';
const STORAGE_BUCKET_ADMIN = 'products';
async function uploadMediaFile(fileOrBlob, { folder = 'products', filename = 'media', maxWidth = 600, maxHeight = 600, quality = 0.72, context = 'product' } = {}) {
    if (!fileOrBlob) {
        throw new Error("Aucun média fourni pour le téléversement.");
    }
    // 1. Compression optimisée côté client vers format WebP
    let blob = null;
    let mime = 'image/webp';
    let extension = 'webp';
    if (fileOrBlob instanceof Blob && fileOrBlob.type === 'image/webp') {
        blob = fileOrBlob;
    } else {
        try {
            const compressed = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$image$2d$compressor$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["compressImageToBlob"])(fileOrBlob, {
                maxWidth,
                maxHeight,
                quality,
                format: 'webp'
            });
            blob = compressed.blob;
            mime = compressed.mime;
            extension = compressed.extension;
        } catch (compErr) {
            console.warn('[StorageService] Échec compression WebP, repli binaire brut:', compErr);
            if (typeof fileOrBlob === 'string' && fileOrBlob.startsWith('data:image/')) {
                blob = (0, __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$utils$2f$image$2d$compressor$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["dataURLtoBlob"])(fileOrBlob);
                mime = blob.type || 'image/jpeg';
            } else if (fileOrBlob instanceof Blob) {
                blob = fileOrBlob;
                mime = fileOrBlob.type || 'image/jpeg';
            } else {
                throw compErr;
            }
        }
    }
    // 2. Stratégie Prioritaire : Cloudflare R2 via URL pré-signée
    try {
        const { data: sessionData } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.getSession();
        const token = sessionData?.session?.access_token;
        if (token) {
            const presignRes = await fetch('/api/get-r2-upload-url', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    filename,
                    contentType: mime,
                    folder
                })
            });
            if (presignRes.ok) {
                const presignData = await presignRes.json();
                if (presignData.success && presignData.uploadUrl && presignData.publicUrl) {
                    const putRes = await fetch(presignData.uploadUrl, {
                        method: 'PUT',
                        headers: {
                            'Content-Type': mime,
                            'Cache-Control': 'public, max-age=31536000, immutable'
                        },
                        body: blob
                    });
                    if (putRes.ok) {
                        return presignData.publicUrl;
                    } else {
                        console.warn('[StorageService] Erreur PUT Cloudflare R2 (Statut ' + putRes.status + '), repli sur Supabase...');
                    }
                } else if (presignData.fallbackToSupabase) {
                // Signal normal de fallback (ex: R2 non encore configuré en local)
                }
            }
        }
    } catch (r2Err) {
        console.warn('[StorageService] Échec tentative Cloudflare R2, bascule vers Supabase Storage:', r2Err);
    }
    // 3. Stratégie de Secours : Supabase Storage (avec cacheControl 1 an explicite)
    const targetBucket = folder === 'carousel' || folder === 'partners' ? STORAGE_BUCKET_ADMIN : STORAGE_BUCKET_PRODUCTS;
    const s3FileName = `${folder}/${Date.now()}_${filename}.${extension}`;
    let { data: uploadData, error: uploadErr } = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].storage.from(targetBucket).upload(s3FileName, blob, {
        contentType: mime,
        cacheControl: '31536000',
        upsert: true
    });
    if (uploadErr) {
        console.warn('[StorageService] Échec premier essai Supabase, rafraîchissement auth...', uploadErr);
        try {
            await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].auth.refreshSession();
            const retry = await __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].storage.from(targetBucket).upload(s3FileName, blob, {
                contentType: mime,
                cacheControl: '31536000',
                upsert: true
            });
            uploadData = retry.data;
            uploadErr = retry.error;
        } catch  {}
    }
    if (uploadErr) {
        console.error('[StorageService] Échec complet du stockage:', uploadErr);
        throw new Error(`Échec du téléversement (${uploadErr.message || 'Erreur stockage'}). Veuillez réessayer.`);
    }
    const { data: publicUrlData } = __TURBOPACK__imported__module__$5b$project$5d2f$src$2f$services$2f$supabase$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["supabase"].storage.from(targetBucket).getPublicUrl(s3FileName);
    return publicUrlData?.publicUrl || null;
}
const __TURBOPACK__default__export__ = {
    uploadMediaFile
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/services/supabase.js [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "supabase",
    ()=>supabase
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$supabase$2d$js$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/@supabase/supabase-js/dist/index.mjs [app-client] (ecmascript) <locals>");
var __TURBOPACK__import$2e$meta__ = {
    get url () {
        return __turbopack_context__.F("src/services/supabase.js");
    },
    env: {
        DEV: true,
        PROD: false,
        MODE: "development",
        BASE_URL: "/",
        SSR: false
    },
    get turbopackHot () {
        return __turbopack_context__.m.hot;
    }
};
;
const viteEnv = ("TURBOPACK compile-time truthy", 1) ? __TURBOPACK__import$2e$meta__.env : "TURBOPACK unreachable";
const nodeEnv = typeof __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"] !== 'undefined' && __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].env ? __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].env : {};
const SUPABASE_URL = nodeEnv.NEXT_PUBLIC_SUPABASE_URL || viteEnv.VITE_SUPABASE_URL || nodeEnv.VITE_SUPABASE_URL || 'https://fqulqgdjusfzhcjpvyay.supabase.co';
const SUPABASE_ANON_KEY = nodeEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY || viteEnv.VITE_SUPABASE_ANON_KEY || nodeEnv.VITE_SUPABASE_ANON_KEY || 'sb_publishable_QiS6HTBjjJo423rgUxdQ5A_A5NySDl7';
// Tolérance pour les environnements Node.js (tests, build, scripts) sans WebSocket natif
if (typeof WebSocket === 'undefined') {
    try {
        globalThis.WebSocket = class MockWebSocket {
            constructor(){}
            addEventListener() {}
            removeEventListener() {}
            send() {}
            close() {}
        };
    } catch (_) {}
}
const supabase = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$supabase$2f$supabase$2d$js$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["createClient"])(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
    }
});
const __TURBOPACK__default__export__ = supabase;
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/utils/image-compressor.js [app-client] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "compressImage",
    ()=>compressImage,
    "compressImageToBlob",
    ()=>compressImageToBlob,
    "dataURLtoBlob",
    ()=>dataURLtoBlob,
    "default",
    ()=>__TURBOPACK__default__export__,
    "getFallbackStorageUrl",
    ()=>getFallbackStorageUrl,
    "resolveMediaUrl",
    ()=>resolveMediaUrl
]);
/**
 * Module de redimensionnement et de compression d'images multi-stratégies via Canvas HTML5.
 * Optimisé pour les connexions mobiles, les smartphones (Android / iOS / Safari)
 * et le stockage Cloudflare R2 / Supabase Storage.
 * Format privilégié : WebP (75% plus léger que JPEG) avec repli transparent sur JPEG.
 */ /**
 * Charge une source image (File, Blob, string dataURL) sous forme de bitmap ou Image HTML dessinable.
 * Met en œuvre une cascade de 4 stratégies de lecture pour éviter les erreurs de lecture
 * (NotReadableError, permissions Android expirées, saturation mémoire sur photos 48MP) :
 * 1. createImageBitmap (asynchrone, hors thread principal, orientation EXIF automatique, zéro Base64)
 * 2. URL.createObjectURL (léger, streaming natif du navigateur sans duplication mémoire)
 * 3. FileReader.readAsDataURL (voie classique avec gestion rigoureuse des erreurs)
 * 4. file.arrayBuffer() -> Blob -> ObjectURL (solution de secours si les métadonnées de fichier sont instables)
 *
 * @param {File|Blob|string} file
 * @returns {Promise<{ source: CanvasImageSource, width: number, height: number, isBitmap?: boolean, cleanup?: Function }>}
 */ async function loadImageSource(file) {
    if (typeof file === 'string') {
        if (!file.startsWith('data:image/')) {
            throw new Error("Chaîne d'image invalide (attendu data:image/...).");
        }
        return new Promise((resolve, reject)=>{
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = ()=>resolve({
                    source: img,
                    width: img.naturalWidth || img.width,
                    height: img.naturalHeight || img.height
                });
            img.onerror = ()=>reject(new Error("Impossible de charger les données de l'image."));
            img.src = file;
        });
    }
    // Stratégie 1 : createImageBitmap (le plus moderne et économe en RAM)
    if (("TURBOPACK compile-time value", "object") !== 'undefined' && typeof window.createImageBitmap === 'function') {
        try {
            let bitmap = null;
            try {
                bitmap = await window.createImageBitmap(file, {
                    imageOrientation: 'from-image'
                });
            } catch  {
                bitmap = await window.createImageBitmap(file);
            }
            if (bitmap && bitmap.width > 0 && bitmap.height > 0) {
                return {
                    source: bitmap,
                    width: bitmap.width,
                    height: bitmap.height,
                    isBitmap: true,
                    cleanup: ()=>{
                        try {
                            if (typeof bitmap.close === 'function') bitmap.close();
                        } catch  {}
                    }
                };
            }
        } catch  {
        // Repli gracieux vers la stratégie 2
        }
    }
    // Stratégie 2 : URL.createObjectURL (léger et sans conversion Base64 en mémoire)
    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        try {
            const objectUrl = URL.createObjectURL(file);
            const loadedImg = await new Promise((resolve, reject)=>{
                const img = new Image();
                img.onload = ()=>resolve(img);
                img.onerror = (err)=>reject(err);
                img.src = objectUrl;
            });
            return {
                source: loadedImg,
                width: loadedImg.naturalWidth || loadedImg.width,
                height: loadedImg.naturalHeight || loadedImg.height,
                cleanup: ()=>{
                    try {
                        URL.revokeObjectURL(objectUrl);
                    } catch  {}
                }
            };
        } catch  {
        // Repli vers stratégie 3
        }
    }
    // Stratégie 3 : FileReader.readAsDataURL
    if (typeof FileReader !== 'undefined') {
        try {
            const dataUrl = await new Promise((resolve, reject)=>{
                const reader = new FileReader();
                reader.onload = (event)=>resolve(event.target.result);
                reader.onerror = ()=>{
                    const errDetail = reader.error?.name || reader.error?.message || 'fichier verrouillé ou permission révoquée';
                    reject(new Error(`Erreur de lecture du fichier (${errDetail})`));
                };
                reader.readAsDataURL(file);
            });
            const loadedImg = await new Promise((resolve, reject)=>{
                const img = new Image();
                img.onload = ()=>resolve(img);
                img.onerror = ()=>reject(new Error("Impossible de décoder l'image après lecture."));
                img.src = dataUrl;
            });
            return {
                source: loadedImg,
                width: loadedImg.naturalWidth || loadedImg.width,
                height: loadedImg.naturalHeight || loadedImg.height
            };
        } catch  {
        // Repli vers stratégie 4 si FileReader a échoué
        }
    }
    // Stratégie 4 : file.arrayBuffer() -> Blob -> ObjectURL
    if (file && typeof file.arrayBuffer === 'function' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        try {
            const buffer = await file.arrayBuffer();
            const freshBlob = new Blob([
                buffer
            ], {
                type: file.type || 'image/jpeg'
            });
            const objectUrl = URL.createObjectURL(freshBlob);
            const loadedImg = await new Promise((resolve, reject)=>{
                const img = new Image();
                img.onload = ()=>resolve(img);
                img.onerror = (err)=>reject(err);
                img.src = objectUrl;
            });
            return {
                source: loadedImg,
                width: loadedImg.naturalWidth || loadedImg.width,
                height: loadedImg.naturalHeight || loadedImg.height,
                cleanup: ()=>{
                    try {
                        URL.revokeObjectURL(objectUrl);
                    } catch  {}
                }
            };
        } catch  {
        // Échec complet de la cascade
        }
    }
    throw new Error("Impossible de lire cette photo (format non reconnu ou fichier corrompu). Veuillez prendre une nouvelle photo ou sélectionner un fichier JPEG/PNG valide.");
}
/**
 * Détermine si le navigateur supporte l'exportation Canvas en WebP.
 * @returns {boolean}
 */ function isWebpSupported() {
    if (typeof document === 'undefined') return false;
    try {
        const testCanvas = document.createElement('canvas');
        testCanvas.width = 1;
        testCanvas.height = 1;
        const uri = testCanvas.toDataURL('image/webp');
        return uri.startsWith('data:image/webp');
    } catch  {
        return false;
    }
}
async function compressImage(file, { maxWidth = 600, maxHeight = 600, quality = 0.72, format = 'webp' } = {}) {
    if (!file) {
        throw new Error("Aucun fichier image fourni.");
    }
    // Si exécuté hors navigateur (environnement Node.js pur pour tests)
    if (typeof document === 'undefined') {
        if (typeof file === 'string' && file.startsWith('data:image/')) {
            return file;
        }
        return 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==';
    }
    let loaded = null;
    try {
        loaded = await loadImageSource(file);
    } catch (loadErr) {
        console.error('[ImageCompressor] Échec du chargement de la source image:', loadErr);
        throw loadErr;
    }
    const { source, width, height, isBitmap, cleanup } = loaded;
    try {
        let targetWidth = width || maxWidth;
        let targetHeight = height || maxHeight;
        // Conservation stricte du ratio d'aspect
        if (targetWidth > targetHeight) {
            if (targetWidth > maxWidth) {
                targetHeight = Math.round(targetHeight * (maxWidth / targetWidth));
                targetWidth = maxWidth;
            }
        } else {
            if (targetHeight > maxHeight) {
                targetWidth = Math.round(targetWidth * (maxHeight / targetHeight));
                targetHeight = maxHeight;
            }
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, targetWidth);
        canvas.height = Math.max(1, targetHeight);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            throw new Error("Impossible d'obtenir le contexte Canvas 2D pour compresser l'image.");
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(source, 0, 0, targetWidth, targetHeight);
        let mimeType = 'image/jpeg';
        if (format === 'webp' && isWebpSupported()) {
            mimeType = 'image/webp';
        }
        let compressedDataUrl = canvas.toDataURL(mimeType, quality);
        // Si le navigateur a renvoyé image/png en repli forcé, basculer sur image/jpeg
        if (mimeType === 'image/webp' && compressedDataUrl.startsWith('data:image/png')) {
            compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        return compressedDataUrl;
    } finally{
        if (typeof cleanup === 'function') cleanup();
        if (isBitmap && source && typeof source.close === 'function') {
            try {
                source.close();
            } catch  {}
        }
    }
}
function dataURLtoBlob(dataUrl) {
    if (dataUrl instanceof Blob) {
        return dataUrl;
    }
    if (!dataUrl || typeof dataUrl !== 'string') {
        throw new TypeError("dataUrl invalide fourni à dataURLtoBlob.");
    }
    const parts = dataUrl.split(',');
    if (parts.length < 2) {
        throw new TypeError("Format dataUrl invalide (virgule manquante).");
    }
    const mimeMatch = parts[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/webp';
    const binaryStr = atob(parts[1]);
    const n = binaryStr.length;
    const u8arr = new Uint8Array(n);
    for(let i = 0; i < n; i++){
        u8arr[i] = binaryStr.charCodeAt(i);
    }
    return new Blob([
        u8arr
    ], {
        type: mime
    });
}
async function compressImageToBlob(file, options = {}) {
    const dataUrl = await compressImage(file, options);
    const blob = dataURLtoBlob(dataUrl);
    const mime = blob.type || 'image/webp';
    const extension = mime === 'image/webp' ? 'webp' : mime === 'image/png' ? 'png' : 'jpg';
    return {
        blob,
        dataUrl,
        mime,
        extension
    };
}
function resolveMediaUrl(url) {
    if (!url || typeof url !== 'string') return url || '';
    const SUPABASE_STORAGE_PREFIX = 'https://fqulqgdjusfzhcjpvyay.supabase.co/storage/v1/object/public/';
    const R2_PUBLIC_PREFIX = 'https://pub-2f882764059641cba8e6c2a55d1bdefe.r2.dev/';
    if (url.startsWith(SUPABASE_STORAGE_PREFIX)) {
        // Détection de la date d'upload par timestamp 13 chiffres (ex: 1795031169525)
        // La coupure de migration R2 a eu lieu le 17 Nov 2026 à 02:16:12 UTC (timestamp 1794881772000)
        const timestampMatch = url.match(/\/(\d{13})_/);
        if (timestampMatch && Number(timestampMatch[1]) > 1794881772000) {
            return url;
        }
        return url.replace(SUPABASE_STORAGE_PREFIX, R2_PUBLIC_PREFIX);
    }
    return url;
}
function getFallbackStorageUrl(url) {
    if (!url || typeof url !== 'string') return '';
    const SUPABASE_STORAGE_PREFIX = 'https://fqulqgdjusfzhcjpvyay.supabase.co/storage/v1/object/public/';
    const R2_PUBLIC_PREFIX = 'https://pub-2f882764059641cba8e6c2a55d1bdefe.r2.dev/';
    if (url.startsWith(R2_PUBLIC_PREFIX)) {
        return url.replace(R2_PUBLIC_PREFIX, SUPABASE_STORAGE_PREFIX);
    }
    return url;
}
const __TURBOPACK__default__export__ = {
    compressImage,
    compressImageToBlob,
    dataURLtoBlob,
    resolveMediaUrl,
    getFallbackStorageUrl
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/utils/levenshtein.js [app-client] (ecmascript)",((__turbopack_context__) => {


/**
 * Module utilitaire de calcul de distance d'édition (Levenshtein)
 * Permet la recherche tolérante aux fautes de frappe dans le catalogue Campus Market.
 */ /**
 * Calcule la distance de Levenshtein entre deux chaînes de caractères.
 * @param {string} s - Première chaîne (ex: terme de recherche saisi par l'étudiant)
 * @param {string} t - Deuxième chaîne (ex: titre d'un produit ou mot-clé)
 * @returns {number} Nombre minimal d'opérations (insertion, suppression, substitution)
 */ __turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "isFuzzyMatch",
    ()=>isFuzzyMatch,
    "levenshteinDistance",
    ()=>levenshteinDistance
]);
function levenshteinDistance(s, t) {
    if (!s) return t ? t.length : 0;
    if (!t) return s ? s.length : 0;
    const sStr = String(s).toLowerCase();
    const tStr = String(t).toLowerCase();
    if (sStr === tStr) return 0;
    const arr = [];
    for(let i = 0; i <= tStr.length; i++){
        arr[i] = [
            i
        ];
        for(let j = 1; j <= sStr.length; j++){
            arr[i][j] = i === 0 ? j : Math.min(arr[i - 1][j] + 1, arr[i][j - 1] + 1, arr[i - 1][j - 1] + (sStr[j - 1] === tStr[i - 1] ? 0 : 1));
        }
    }
    return arr[tStr.length][sStr.length];
}
function isFuzzyMatch(word, query, maxDistance = 2) {
    if (!word || !query) return false;
    const cleanWord = String(word).toLowerCase().trim();
    const cleanQuery = String(query).toLowerCase().trim();
    if (cleanWord.includes(cleanQuery)) return true;
    return levenshteinDistance(cleanWord, cleanQuery) <= maxDistance;
}
const __TURBOPACK__default__export__ = levenshteinDistance;
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/utils/router.js [app-client] (ecmascript)",((__turbopack_context__) => {


/**
 * Utilitaire de routage pour Campus Market.
 * Gère la résolution des fragments (#hash) et query params de façon déterministe et tolérante.
 */ /**
 * Résout la vue et les paramètres cibles à partir d'un hash et/ou d'une chaîne de recherche.
 * @param {string} [rawHash=''] - Fragment d'URL (ex: '#shop/UUID', '#seller/UUID', '#seller')
 * @param {string|URLSearchParams} [search=''] - Chaîne de requête éventuelle (ex: '?shop=UUID')
 * @returns {{ view: 'catalog' | 'shop' | 'seller' | 'admin' | 'orders' | 'product' | 'profile', params: Object }}
 */ __turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "resolveRoute",
    ()=>resolveRoute
]);
function resolveRoute(rawHash = '', search = '') {
    const raw = (rawHash || '').trim();
    const hash = raw.toLowerCase();
    // 1. Sous-onglets réservés de l'Espace Vendeur (#seller/orders, #seller/products, #seller/add, #seller/add-product, #seller/profile, #seller/dashboard)
    const sellerSubTabMatch = raw.match(/^#seller\/(orders|products|add-product|add|dashboard|profile)(?:[/?#]|$)/i);
    if (sellerSubTabMatch) {
        const sub = sellerSubTabMatch[1].toLowerCase();
        const subTab = sub === 'add' ? 'add-product' : sub;
        return {
            view: 'seller',
            params: {
                subTab
            }
        };
    }
    // 2. Vitrine marchande publique : #shop/UUID ou tolérance rétroactive #seller/UUID ou #vendeur/UUID
    const shopMatch = raw.match(/^#(?:shop|seller|vendeur)\/([^?#]+)/i);
    if (shopMatch && shopMatch[1]) {
        const sellerId = shopMatch[1].replace(/\/+$/, '').trim();
        if (sellerId) {
            return {
                view: 'shop',
                params: {
                    sellerId
                }
            };
        }
    }
    // 3. Fiche produit en deep-link (#product/UUID)
    if (hash.startsWith('#product/')) {
        const rawId = raw.slice(9);
        const productId = rawId.split('?')[0].replace(/\/+$/, '').trim();
        if (productId) {
            return {
                view: 'product',
                params: {
                    productId
                }
            };
        }
    }
    // 3.b. Fiche Partenaire en deep-link (#partner/UUID)
    if (hash.startsWith('#partner/')) {
        const rawId = raw.slice(9);
        const partnerId = rawId.split('?')[0].replace(/\/+$/, '').trim();
        if (partnerId) {
            return {
                view: 'catalog',
                params: {
                    partnerId
                }
            };
        }
    }
    // 4. Espace SuperAdmin (#admin)
    if (hash === '#admin' || hash.startsWith('#admin?')) {
        return {
            view: 'admin',
            params: {}
        };
    }
    // 5. Espace Vendeur Privé (Backoffice - onglet dashboard par défaut)
    if (hash === '#seller' || hash.startsWith('#seller?')) {
        return {
            view: 'seller',
            params: {
                subTab: 'dashboard'
            }
        };
    }
    // 6. Profil public/unifié (#profile); le profil vendeur privé reste sous #seller/profile
    if (hash === '#profile' || hash.startsWith('#profile?') || hash.startsWith('#profile/')) {
        return {
            view: 'profile',
            params: {}
        };
    }
    // 5. Suivi des commandes (#orders)
    if (hash === '#orders' || hash.startsWith('#orders?')) {
        return {
            view: 'orders',
            params: {}
        };
    }
    // 5.b. Classement Officiel des Vendeurs (#leaderboard ou #classement -> redirige vers l'Espace Vendeur)
    if (hash === '#leaderboard' || hash.startsWith('#leaderboard?') || hash === '#classement' || hash.startsWith('#classement?')) {
        return {
            view: 'seller',
            params: {
                subTab: 'leaderboard'
            }
        };
    }
    // 5.c. Publication d'annonce étudiante (#passer-annonce ou #nouvelle-annonce ou #annonce)
    if (hash === '#passer-annonce' || hash.startsWith('#passer-annonce?') || hash === '#nouvelle-annonce' || hash.startsWith('#nouvelle-annonce?') || hash === '#annonce' || hash.startsWith('#annonce?')) {
        return {
            view: 'student-ad',
            params: {}
        };
    }
    // 5.d. Pages Vie de Campus actuelles et à venir (#logements, #logements/publier, #evenements, #partenaires)
    const housingPublishPathMatch = raw.match(/^#(?:logements|housing|amicales)\/publier(?:[/?#]|$)/i);
    if (housingPublishPathMatch) {
        return {
            view: 'housing',
            params: {
                openSubmit: true
            }
        };
    }
    if (hash === '#logements' || hash.startsWith('#logements?') || hash === '#housing' || hash.startsWith('#housing?') || hash === '#amicales' || hash.startsWith('#amicales?')) {
        let openSubmit = false;
        try {
            const qIdx = raw.indexOf('?');
            if (qIdx !== -1) {
                const params = new URLSearchParams(raw.slice(qIdx + 1));
                openSubmit = params.get('publish') === '1' || params.get('action') === 'publish';
            }
        } catch  {}
        return {
            view: 'housing',
            params: openSubmit ? {
                openSubmit: true
            } : {}
        };
    }
    const eventPathMatch = raw.match(/^#(?:evenements|events)\/([^?#]+)/i);
    if (eventPathMatch && eventPathMatch[1]) {
        const eventId = eventPathMatch[1].replace(/\/+$/, '').trim();
        if (eventId) {
            return {
                view: 'events',
                params: {
                    eventId
                }
            };
        }
    }
    if (hash === '#evenements' || hash.startsWith('#evenements?') || hash === '#events' || hash.startsWith('#events?')) {
        let eventId = null;
        try {
            const qIdx = raw.indexOf('?');
            if (qIdx !== -1) {
                const params = new URLSearchParams(raw.slice(qIdx + 1));
                eventId = params.get('id') || null;
            }
        } catch  {}
        return {
            view: 'events',
            params: {
                eventId
            }
        };
    }
    const donationPathMatch = raw.match(/^#(?:dons|don|donations|solidarite)\/([^?#]+)/i);
    if (donationPathMatch && donationPathMatch[1]) {
        const donationId = donationPathMatch[1].replace(/\/+$/, '').trim();
        if (donationId) {
            return {
                view: 'donations',
                params: {
                    donationId
                }
            };
        }
    }
    if (hash === '#dons' || hash.startsWith('#dons?') || hash === '#don' || hash.startsWith('#don?') || hash === '#donations' || hash.startsWith('#donations?') || hash === '#solidarite' || hash.startsWith('#solidarite?')) {
        let donationId = null;
        try {
            const qIdx = raw.indexOf('?');
            if (qIdx !== -1) {
                const params = new URLSearchParams(raw.slice(qIdx + 1));
                donationId = params.get('id') || null;
            }
        } catch  {}
        return {
            view: 'donations',
            params: {
                donationId
            }
        };
    }
    if (hash === '#amicale-dashboard' || hash.startsWith('#amicale-dashboard?') || hash === '#espace-amicale' || hash.startsWith('#espace-amicale?')) {
        return {
            view: 'amicale-dashboard',
            params: {}
        };
    }
    if (hash === '#partenaires' || hash.startsWith('#partenaires?') || hash === '#partners' || hash.startsWith('#partners?')) {
        return {
            view: 'partners',
            params: {}
        };
    }
    // 6. Pages institutionnelles & légales (#about, #terms, #privacy)
    if (hash === '#about' || hash.startsWith('#about?') || hash === '#a-propos' || hash.startsWith('#a-propos?')) {
        return {
            view: 'about',
            params: {}
        };
    }
    if (hash === '#terms' || hash.startsWith('#terms?') || hash === '#cgu' || hash.startsWith('#cgu?') || hash === '#conditions' || hash.startsWith('#conditions?') || hash === '#regles' || hash.startsWith('#regles?')) {
        return {
            view: 'terms',
            params: {}
        };
    }
    if (hash === '#privacy' || hash.startsWith('#privacy?') || hash === '#confidentialite' || hash.startsWith('#confidentialite?') || hash === '#donnees-personnelles' || hash.startsWith('#donnees-personnelles?')) {
        return {
            view: 'privacy',
            params: {}
        };
    }
    // 7. Support des paramètres d'URL (?shop=UUID ou ?seller=UUID)
    try {
        const searchStr = typeof search === 'string' ? search : ("TURBOPACK compile-time truthy", 1) ? window.location.search : "TURBOPACK unreachable";
        if (searchStr) {
            const urlParams = new URLSearchParams(searchStr);
            const querySellerId = urlParams.get('shop') || urlParams.get('seller') || urlParams.get('vendeur');
            if (querySellerId && querySellerId.trim()) {
                return {
                    view: 'shop',
                    params: {
                        sellerId: querySellerId.trim()
                    }
                };
            }
            const queryEventId = urlParams.get('event') || urlParams.get('evenement');
            if (queryEventId && queryEventId.trim()) {
                return {
                    view: 'events',
                    params: {
                        eventId: queryEventId.trim()
                    }
                };
            }
            const queryDonationId = urlParams.get('don') || urlParams.get('donation');
            if (queryDonationId && queryDonationId.trim()) {
                return {
                    view: 'donations',
                    params: {
                        donationId: queryDonationId.trim()
                    }
                };
            }
        }
    } catch  {}
    // 6.b. Route directe /evenement/:id (fallback local hors Vercel rewrites)
    if (!raw && ("TURBOPACK compile-time value", "object") !== 'undefined' && window.location?.pathname) {
        const pathMatch = window.location.pathname.match(/^\/evenement\/([^/?#]+)/i);
        if (pathMatch && pathMatch[1]) {
            return {
                view: 'events',
                params: {
                    eventId: decodeURIComponent(pathMatch[1]).trim()
                }
            };
        }
    }
    // 7. Catalogue par défaut
    return {
        view: 'catalog',
        params: {}
    };
}
const __TURBOPACK__default__export__ = {
    resolveRoute
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),"[project]/src/utils/security.js [app-client] (ecmascript)",((__turbopack_context__) => {


/**
 * Module d'utilitaires de sécurité et d'échappement pour Campus Market.
 * Prévient les attaques XSS (Cross-Site Scripting) et valide les règles métiers de l'UIDT.
 */ /**
 * Échappe les caractères HTML dangereux pour éviter les failles XSS lors des injections dans le DOM.
 * @param {string|null|undefined} str - Chaîne de caractères à assainir
 * @returns {string} Chaîne sécurisée
 */ __turbopack_context__.s([
    "assertStrongPassword",
    ()=>assertStrongPassword,
    "default",
    ()=>__TURBOPACK__default__export__,
    "escapeHTML",
    ()=>escapeHTML,
    "formatSenegalPhone",
    ()=>formatSenegalPhone,
    "isUniversityEmail",
    ()=>isUniversityEmail,
    "isValidSenegalPhone",
    ()=>isValidSenegalPhone,
    "sanitizeSafeUrl",
    ()=>sanitizeSafeUrl,
    "validatePasswordStrength",
    ()=>validatePasswordStrength
]);
function escapeHTML(str) {
    if (str === null || str === undefined) {
        return '';
    }
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}
function isUniversityEmail(email) {
    if (!email || typeof email !== 'string') return false;
    return email.trim().toLowerCase().endsWith('@univ-thies.sn');
}
function isValidSenegalPhone(phone) {
    if (!phone || typeof phone !== 'string') return false;
    const trimmed = phone.trim();
    if (!/^[0-9+\s\-().]+$/.test(trimmed)) return false;
    let clean = trimmed.replace(/[^0-9]/g, '');
    if (clean.startsWith('00221') && clean.length === 14) {
        clean = clean.slice(5);
    } else if (clean.startsWith('221') && clean.length === 12) {
        clean = clean.slice(3);
    }
    return /^(7[05678]|3[036])[0-9]{7}$/.test(clean);
}
function formatSenegalPhone(phone) {
    if (!phone) return '';
    const cleaned = String(phone).replace(/[^0-9]/g, '');
    if (!cleaned.startsWith('221') && cleaned.length === 9) {
        return `221${cleaned}`;
    }
    return cleaned;
}
/**
 * Liste noire de mots de passe triviaux ou historiquement exposés à rejeter systématiquement.
 */ const FORBIDDEN_WEAK_PASSWORDS = new Set([
    'password',
    'password1',
    'password123',
    '12345678',
    '123456789',
    '1234567890',
    'azerty123',
    'qwerty123',
    'admin123',
    'admin1234',
    'campus123',
    'campus1234',
    'campus1234!',
    'campusmarket',
    'senegal123'
]);
function validatePasswordStrength(password) {
    if (!password || typeof password !== 'string') {
        return {
            valid: false,
            error: 'Le mot de passe est requis.'
        };
    }
    if (password.length < 8) {
        return {
            valid: false,
            error: 'Le mot de passe doit contenir au moins 8 caractères.'
        };
    }
    if (FORBIDDEN_WEAK_PASSWORDS.has(password.trim().toLowerCase())) {
        return {
            valid: false,
            error: 'Ce mot de passe est trop courant ou interdit. Veuillez choisir un mot de passe personnel unique.'
        };
    }
    if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
        return {
            valid: false,
            error: 'Le mot de passe doit inclure au moins une majuscule, une minuscule et un chiffre.'
        };
    }
    return {
        valid: true,
        error: null
    };
}
function assertStrongPassword(password) {
    const res = validatePasswordStrength(password);
    if (!res.valid) {
        throw new Error(res.error);
    }
}
function sanitizeSafeUrl(rawUrl, fallback = '/') {
    const clean = String(rawUrl || '').trim();
    if (!clean) return fallback;
    if (clean.startsWith('/') && !clean.startsWith('//') || clean.startsWith('#')) {
        return clean;
    }
    try {
        const parsed = new URL(clean);
        if (parsed.protocol === 'https:') {
            return parsed.href;
        }
        if (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) {
            return parsed.href;
        }
    } catch  {
    // URL invalide
    }
    return fallback;
}
const __TURBOPACK__default__export__ = {
    escapeHTML,
    sanitizeSafeUrl,
    isUniversityEmail,
    formatSenegalPhone,
    isValidSenegalPhone,
    validatePasswordStrength,
    assertStrongPassword
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
})]);})()

//# sourceMappingURL=src_0638fkp02iyys._.js.map