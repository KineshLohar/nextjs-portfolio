"use server";

import "server-only";

import { z } from "zod";

import connectDB from "@/db/connectDB";
import ContactRequest from "@/models/ContactRequestModel";
import { isRateLimited } from "@/lib/rate-limit";
import { sendMail } from "@/lib/send-mail";
import type { ServerResponse } from "@/types/action-response.types";
import {
    contactSchema,
    type ContactInput,
} from "@/lib/validations/contact.validation";
import { requireAuth } from "../server-auth";

export type ContactState = {
    status: "idle" | "success" | "error";
    message?: string;
    errors?: Partial<Record<keyof ContactInput, string>>;
    /** What the visitor typed, so an error never empties the form. */
    values?: Partial<ContactInput>;
};

const sent: ContactState = {
    status: "success",
    message:
        "Thank you. Your message has arrived, and I will reply by email.",
};

export async function createContactRequest(
    _previous: ContactState,
    formData: FormData
): Promise<ContactState> {
    const text = (name: keyof ContactInput) => {
        const value = formData.get(name);
        return typeof value === "string" ? value : "";
    };
    const values = {
        fullName: text("fullName"),
        email: text("email"),
        message: text("message"),
    };
    const failed = (message: string): ContactState => ({
        status: "error",
        message,
        values,
    });

    try {
        const parsed = contactSchema.safeParse({
            ...values,
            website: text("website"),
        });

        if (!parsed.success) {
            const { fieldErrors } = z.flattenError(parsed.error);

            return {
                ...failed(
                    "Your message was not sent. Please correct the fields marked below."
                ),
                errors: {
                    fullName: fieldErrors.fullName?.[0],
                    email: fieldErrors.email?.[0],
                    message: fieldErrors.message?.[0],
                },
            };
        }

        // Only bots fill the hidden field. Let them think it worked.
        if (parsed.data.website) {
            return sent;
        }

        if (await isRateLimited("contact", 5, 60 * 60 * 1000)) {
            return failed(
                "Too many messages came from your connection in the last hour. Please try again later."
            );
        }

        await connectDB();

        const {
            fullName,
            email,
            message,
        } = parsed.data;

        await ContactRequest.create({
            fullName,
            email,
            message,
        });

        const emailSubject =
            `New Contact Request from ${fullName}`;

        const emailText = [
            "New Contact Request",
            "",
            `Name: ${fullName}`,
            `Email: ${email}`,
            "",
            "Message:",
            message,
        ].join("\n");

        const emailHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2>New Contact Request</h2>

                <p>
                    <strong>Name:</strong>
                    ${escapeHtml(fullName)}
                </p>

                <p>
                    <strong>Email:</strong>
                    ${escapeHtml(email)}
                </p>

                <p>
                    <strong>Message:</strong>
                </p>

                <p>
                    ${escapeHtml(message).replace(/\n/g, "<br />")}
                </p>
            </div>
        `;

        // The message is already saved, so a mail failure must not make the visitor resend it.
        try {
            await sendMail({
                replyTo: email,
                subject: emailSubject,
                text: emailText,
                html: emailHtml,
            });
        } catch (error) {
            console.error(
                "[createContactRequest] Mail not sent:",
                error instanceof Error ? error.message : "unknown error"
            );
        }

        return sent;
    } catch (error) {
        console.error(
            "[createContactRequest]",
            error
        );

        return failed(
            "Your message was not sent because something went wrong here. Please try again."
        );
    }
}

export async function deleteContactRequest(
    id: string
) {
    try {
        await requireAuth();

        if (!id) {
            return {
                success: false,
                data: null,
                error:
                    "Contact request ID is required.",
            } satisfies ServerResponse<never>;
        }

        await connectDB();

        const contactRequest =
            await ContactRequest.findById(id);

        if (!contactRequest) {
            return {
                success: false,
                data: null,
                error:
                    "Contact request not found.",
            } satisfies ServerResponse<never>;
        }

        await ContactRequest.findByIdAndDelete(id);

        return {
            success: true,
            data: null,
            error: null,
        } satisfies ServerResponse<null>;
    } catch (error) {
        console.error(
            "[deleteContactRequest]",
            error
        );

        return {
            success: false,
            data: null,
            error:
                "Failed to delete contact request.",
        } satisfies ServerResponse<never>;
    }
}

function escapeHtml(value: string) {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}