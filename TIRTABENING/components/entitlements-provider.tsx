// // components/entitlements-provider.tsx
// "use client";

// import React, {
//     createContext,
//     useContext,
//     useEffect,
//     useMemo,
//     useState,
// } from "react";

// type Ctx = {
//     loading: boolean;
//     features: Set<string>;
//     menus: Set<string>;
//     canFeature: (code: string) => boolean;
//     canAnyFeature: (codes: string[]) => boolean;
//     canMenu: (routeOrCode: string) => boolean;
//     refresh: () => Promise<void>;
// };

// const EntitlementsCtx = createContext<Ctx>({
//     loading: true,
//     features: new Set(),
//     menus: new Set(),
//     canFeature: () => false,
//     canAnyFeature: () => false,
//     canMenu: () => false,
//     refresh: async () => {},
// });

// function norm(s: any) {
//     return String(s ?? "")
//         .trim()
//         .toUpperCase();
// }

// // simpan offering (paket) tenant — kamu bebas pilih sumbernya
// function getOffering(): string {
//     if (typeof window === "undefined") return "basic";
//     return localStorage.getItem("tb_offering") || "basic"; // "basic" | "pro" | ...
// }

// const PRODUCT_CODE =
//     process.env.NEXT_PUBLIC_PRODUCT_CODE ||
//     process.env.PRODUCT_CODE ||
//     "TIRTABENING";

// export function EntitlementsProvider({
//     children,
// }: {
//     children: React.ReactNode;
// }) {
//     const [loading, setLoading] = useState(true);
//     const [features, setFeatures] = useState<Set<string>>(new Set());
//     const [menus, setMenus] = useState<Set<string>>(new Set());

//     const fetchMatrix = async () => {
//         setLoading(true);
//         try {
//             const pkg = getOffering();
//             const url = `/api/public/catalog/offerings/${encodeURIComponent(
//                 PRODUCT_CODE
//             )}/${encodeURIComponent(pkg)}/matrix?include=features,menus`;

//             const res = await fetch(url, { cache: "no-store" });
//             const json = await res.json().catch(() => ({}));

//             if (!res.ok || json?.ok === false) {
//                 setFeatures(new Set());
//                 setMenus(new Set());
//                 setLoading(false);
//                 return;
//             }

//             const feat = new Set<string>();
//             for (const f of json?.data?.features || json?.features || []) {
//                 const active =
//                     f?.enabled === undefined
//                         ? f?.is_active !== false
//                         : !!f.enabled;
//                 const code = norm(f?.feature_code || f?.code);
//                 if (code && active) feat.add(code);
//             }

//             const mset = new Set<string>();
//             for (const m of json?.data?.menus || json?.menus || []) {
//                 const active =
//                     m?.enabled === undefined
//                         ? m?.is_active !== false
//                         : !!m.enabled;
//                 // kamu bisa pakai route_path atau menu_code—sesuaikan dengan panel
//                 const key = norm(m?.menu_code || m?.route_path || m?.path);
//                 if (key && active) mset.add(key);
//             }

//             setFeatures(feat);
//             setMenus(mset);
//         } catch {
//             setFeatures(new Set());
//             setMenus(new Set());
//         } finally {
//             setLoading(false);
//         }
//     };

//     useEffect(() => {
//         fetchMatrix();
//     }, []);

//     const value = useMemo<Ctx>(
//         () => ({
//             loading,
//             features,
//             menus,
//             canFeature: (code: string) => features.has(norm(code)),
//             canAnyFeature: (codes: string[]) =>
//                 codes.some((c) => features.has(norm(c))),
//             canMenu: (routeOrCode: string) => menus.has(norm(routeOrCode)),
//             refresh: fetchMatrix,
//         }),
//         [loading, features, menus]
//     );

//     return (
//         <EntitlementsCtx.Provider value={value}>
//             {children}
//         </EntitlementsCtx.Provider>
//     );
// }

// export function useEntitlements() {
//     return useContext(EntitlementsCtx);
// }
// components/entitlements-provider.tsx
"use client";

import React, {
    createContext,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

type Ctx = {
    loading: boolean;
    offering: string;
    features: Set<string>;
    canFeature: (code: string) => boolean;
    canAnyFeature: (codes: string[]) => boolean;
};

const CtxDefault: Ctx = {
    loading: true,
    offering: "basic",
    features: new Set(),
    canFeature: () => false,
    canAnyFeature: () => false,
};

const EntitlementsCtx = createContext<Ctx>(CtxDefault);

function readOfferingFromClient(): string {
    try {
        const c = document.cookie
            .split("; ")
            .find((x) => x.startsWith("tb_offering="));
        if (c) {
            const v = decodeURIComponent(c.split("=")[1] || "");
            if (v) return v;
        }
    } catch {}
    try {
        const v = localStorage.getItem("tb_offering");
        if (v) return v;
    } catch {}
    return "basic";
}

export function EntitlementsProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    const [loading, setLoading] = useState(true);
    const [offering, setOffering] = useState<string>(() =>
        readOfferingFromClient()
    );
    const [featureSet, setFeatureSet] = useState<Set<string>>(new Set());

    useEffect(() => {
        let cancelled = false;

        async function load() {
            setLoading(true);
            try {
                const current = readOfferingFromClient();
                setOffering(current);

                const product =
                    process.env.NEXT_PUBLIC_PRODUCT_CODE ||
                    process.env.PRODUCT_CODE ||
                    "TIRTABENING";

                const res = await fetch(
                    `/api/public/catalog/offerings/${encodeURIComponent(
                        product
                    )}/${encodeURIComponent(current)}/matrix?include=features`,
                    { cache: "no-store" }
                );
                const json = await res.json().catch(() => ({}));

                if (!res.ok || json?.ok === false) {
                    if (!cancelled) {
                        setFeatureSet(new Set());
                        setLoading(false);
                    }
                    return;
                }

                const features: Array<{
                    feature_code?: string;
                    is_active?: boolean;
                }> = json?.data?.features || json?.features || [];

                const s = new Set<string>();
                for (const f of features) {
                    const code = (f?.feature_code || "").trim().toLowerCase();
                    if (!code) continue;
                    if (f.is_active === false) continue;
                    s.add(code);
                }
                if (!cancelled) {
                    setFeatureSet(s);
                    setLoading(false);
                }
            } catch {
                if (!cancelled) {
                    setFeatureSet(new Set());
                    setLoading(false);
                }
            }
        }

        load();
        return () => {
            cancelled = true;
        };
    }, []);

    const canFeature = useMemo(() => {
        return (code: string) => {
            const wanted = (code || "").trim().toLowerCase();
            if (!wanted) return false;
            // exact atau prefix: punya "export.excel" => lolos "export.excel.laporan.catat.meter"
            for (const f of featureSet) {
                if (f === wanted) return true;
                if (wanted.startsWith(f + ".")) return true;
            }
            return false;
        };
    }, [featureSet]);

    const canAnyFeature = useMemo(() => {
        return (codes: string[]) => codes.some((c) => canFeature(c));
    }, [canFeature]);

    const value: Ctx = {
        loading,
        offering,
        features: featureSet,
        canFeature,
        canAnyFeature,
    };
    return (
        <EntitlementsCtx.Provider value={value}>
            {children}
        </EntitlementsCtx.Provider>
    );
}

export function useEntitlements() {
    return useContext(EntitlementsCtx);
}
