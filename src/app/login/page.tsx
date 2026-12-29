import type { Metadata } from "next";

import "@/matter/matter.css";
import { MatterHost } from "@/matter/host";
import { LoginForm } from "@/components/auth/login-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default function Login() {
  return (
    <>
    <main data-film="login">
      <section data-scene="login" className="flex min-h-svh items-center justify-center p-4 *:pointer-events-auto">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1 className="text-xl">Admin login</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <LoginForm />
        </CardContent>
      </Card>
      </section>
    </main>
    <MatterHost />
    </>
  );
}
