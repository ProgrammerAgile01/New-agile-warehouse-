// "use client";

// import type React from "react";
// import { useState } from "react";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { Label } from "@/components/ui/label";
// import { useRouter } from "next/navigation";
// import { useToast } from "@/hooks/use-toast";

// export function LoginForm() {
//   const [isLoading, setIsLoading] = useState(false);
//   const [formData, setFormData] = useState({ username: "", password: "" });
//   const router = useRouter();
//   const { toast } = useToast();

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     setIsLoading(true);
//     try {
//       const res = await fetch("/api/auth/login", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify(formData),
//       });

//       const data = await res.json();
//       if (!res.ok || !data.ok) throw new Error(data.message || "Login gagal");

//       // simpan info ringan untuk UI (cookie JWT sudah diset httpOnly oleh server)
//       localStorage.setItem("tb_user", JSON.stringify(data.user));

//       toast({
//         title: "Login Berhasil",
//         description: `Selamat datang, ${data.user.name}`,
//       });

//       switch (data?.user?.role) {
//         case "WARGA":
//           router.replace("/warga-dashboard");
//           break;
//         case "PETUGAS":
//           router.replace("/jadwal-pencatatan");
//           break;
//         case "ADMIN":
//           router.replace("/dashboard");
//           break;
//         default:
//           router.replace("/dashboard");
//       }
//     } catch (err) {
//       const message =
//         err instanceof Error ? err.message : "Username / password salah";
//       toast({
//         title: "Login Gagal",
//         description: message,
//         variant: "destructive",
//       });
//       console.log(message)
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   return (
//     <form onSubmit={handleSubmit} className="space-y-4">
//       <div className="space-y-2">
//         <Label htmlFor="username" className="text-base font-medium">
//           Username
//         </Label>
//         <Input
//           id="username"
//           type="text"
//           placeholder="Masukkan username"
//           value={formData.username}
//           onChange={(e) =>
//             setFormData((p) => ({ ...p, username: e.target.value }))
//           }
//           className="h-12 text-base"
//           required
//         />
//       </div>

//       <div className="space-y-2">
//         <Label htmlFor="password" className="text-base font-medium">
//           Password
//         </Label>
//         <Input
//           id="password"
//           type="password"
//           placeholder="Masukkan password"
//           value={formData.password}
//           onChange={(e) =>
//             setFormData((p) => ({ ...p, password: e.target.value }))
//           }
//           className="h-12 text-base"
//           required
//         />
//       </div>

//       <Button
//         type="submit"
//         className="w-full h-12 text-lg font-medium"
//         disabled={isLoading}
//       >
//         {isLoading ? (
//           <div className="flex items-center gap-2">
//             <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
//             Memproses...
//           </div>
//         ) : (
//           "Masuk"
//         )}
//       </Button>
//     </form>
//   );
// }

"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";

type Offering = "basic" | "premium" | "enterprise";

export function LoginForm() {
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({ username: "", password: "" });

    // === offering/paket yang dipilih saat login
    const [offering, setOffering] = useState<Offering>("basic");

    const router = useRouter();
    const { toast } = useToast();

    // Ambil default offering dari localStorage kalau ada
    useEffect(() => {
        try {
            const saved = (localStorage.getItem("tb_offering") || "")
                .trim()
                .toLowerCase();
            if (
                saved === "basic" ||
                saved === "premium" ||
                saved === "enterprise"
            ) {
                setOffering(saved as Offering);
            }
        } catch {}
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    username: formData.username,
                    password: formData.password,
                    offering, // <<=== KIRIM PAKET KE SERVER
                }),
            });

            const data = await res.json();
            if (!res.ok || !data.ok)
                throw new Error(data.message || "Login gagal");

            // Simpan info ringan untuk UI (cookie JWT & tb_offering sudah diset server)
            localStorage.setItem("tb_user", JSON.stringify(data.user));
            if (data.offering) {
                // simpan juga untuk fallback client
                localStorage.setItem("tb_offering", data.offering);
            }

            toast({
                title: "Login Berhasil",
                description: `Selamat datang, ${data.user.name}`,
            });

            // Arahkan sesuai role
            switch (data?.user?.role) {
                case "WARGA":
                    router.replace("/warga-dashboard");
                    break;
                case "PETUGAS":
                    router.replace("/jadwal-pencatatan");
                    break;
                case "ADMIN":
                    router.replace("/dashboard");
                    break;
                default:
                    router.replace("/dashboard");
            }
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : "Username / password salah";
            toast({
                title: "Login Gagal",
                description: message,
                variant: "destructive",
            });
            console.log(message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {/* Pilih Paket / Offering */}
            <div className="space-y-2">
                <Label htmlFor="offering" className="text-base font-medium">
                    Paket
                </Label>
                <select
                    id="offering"
                    className="h-12 w-full rounded-md border bg-background px-3 text-base"
                    value={offering}
                    onChange={(e) => setOffering(e.target.value as Offering)}
                >
                    <option value="basic">Basic</option>
                    <option value="premium">Premium</option>
                    <option value="enterprise">Enterprise</option>
                </select>
            </div>

            <div className="space-y-2">
                <Label htmlFor="username" className="text-base font-medium">
                    Username
                </Label>
                <Input
                    id="username"
                    type="text"
                    placeholder="Masukkan username"
                    value={formData.username}
                    onChange={(e) =>
                        setFormData((p) => ({ ...p, username: e.target.value }))
                    }
                    className="h-12 text-base"
                    required
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="password" className="text-base font-medium">
                    Password
                </Label>
                <Input
                    id="password"
                    type="password"
                    placeholder="Masukkan password"
                    value={formData.password}
                    onChange={(e) =>
                        setFormData((p) => ({ ...p, password: e.target.value }))
                    }
                    className="h-12 text-base"
                    required
                />
            </div>

            <Button
                type="submit"
                className="w-full h-12 text-lg font-medium"
                disabled={isLoading}
            >
                {isLoading ? (
                    <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Memproses...
                    </div>
                ) : (
                    "Masuk"
                )}
            </Button>
        </form>
    );
}
