import { z } from "zod";

export const contactSchema = z.object({
    fullName: z
        .string()
        .trim()
        .min(1, "Please enter your name.")
        .max(100, "Please use 100 characters or fewer."),

    email: z
        .string()
        .trim()
        .email("Please enter an email address, like name@example.com."),

    message: z
        .string()
        .trim()
        .min(1, "Please write a message.")
        .max(5000, "Please use 5,000 characters or fewer."),

    // Honeypot: hidden from people, so it should stay empty.
    website: z.string().max(200).optional(),
});

export type ContactInput =
    z.infer<typeof contactSchema>;