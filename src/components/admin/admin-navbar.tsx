'use client'

import { Button } from "../ui/button"
import { useTransition } from "react"
import { logout } from "@/lib/server-actions/auth.server"

export const AdminNavbar = () => {
    const [isLoggingOut, startTransition] = useTransition();

    const handleSignOut = () => {
        startTransition(async () => {
            await logout();
        });
    };

    return (
        <div className="w-full h-full rounded flex items-center justify-between px-4 bg-card border-b">
            <div>
                Kinesh Lohar
            </div>
            <Button
                type="button"
                disabled={isLoggingOut}
                className="min-h-11 bg-transparent text-foreground hover:bg-accent"
                onClick={handleSignOut}
            >
                {isLoggingOut
                    ? "Signing Out..."
                    : "Sign Out"}
            </Button>
        </div>
    )
}