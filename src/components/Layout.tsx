import Link from "next/link";
import { useRouter } from "next/router";
import { ReactNode } from "react";

type LayoutProps = {
  children: ReactNode;
  roleName?: string;
};

export default function Layout({ children, roleName }: LayoutProps) {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  };

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div>
          <h1>MedScope Assist</h1>
          <p>Clinical authorization intelligence</p>
        </div>
        <nav>
          <Link href="/dashboard">Analyzer</Link>
          <Link href="/consent">Consents</Link>
          <Link href="/admin">Admin</Link>
          <span className="role-chip">{roleName || "Unknown role"}</span>
          <button onClick={handleLogout}>Logout</button>
        </nav>
      </header>
      <main className="content">{children}</main>
    </div>
  );
}
