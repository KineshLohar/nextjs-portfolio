import type { FieldErrors, UseFormRegisterReturn } from "react-hook-form";

import { projectKinds } from "@/lib/validations/project.validation";
import type { CaseStudyInput } from "@/lib/validations/project.validation";
import { Field, FieldError, FieldLabel } from "../ui/field";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";

type Name = keyof CaseStudyInput;

const inputs: { name: Name; label: string; hint?: string; type?: string }[] = [
    { name: "slug", label: "Page address (old links and the project's 3D form stop working if you change it)", hint: "For example eventflow" },
    { name: "order", label: "Position in the list", type: "number" },
    { name: "year", label: "Year", type: "number" },
];

const texts: { name: Name; label: string; hint?: string }[] = [
    { name: "summary", label: "What it does", hint: "One sentence" },
    { name: "role", label: "What you did", hint: "One sentence" },
    { name: "problem", label: "Problem" },
    { name: "decisions", label: "Key decisions", hint: "One per line" },
    { name: "result", label: "Result" },
];

/** The optional case-study fields, shared by the add and edit project forms. */
export const ProjectCaseStudyFields = ({
    register,
    errors,
}: {
    register: (name: Name) => UseFormRegisterReturn;
    errors: FieldErrors<CaseStudyInput>;
}) => (
    <fieldset className="space-y-4 border-t pt-4">
        <legend className="pr-2 text-sm font-medium">Case study (optional)</legend>
        <p className="text-sm text-muted-foreground">The site leaves out what is empty here.</p>

        <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4" {...register("featured")} />
            Show on the resume page
        </label>

        <Field>
            <FieldLabel htmlFor="project-kind">Kind</FieldLabel>
            <select
                id="project-kind"
                className="h-9 rounded-md border bg-card px-3 text-sm"
                {...register("kind")}
            >
                <option value="">Not set</option>
                {projectKinds.map((kind) => (
                    <option key={kind} value={kind}>
                        {kind}
                    </option>
                ))}
            </select>
        </Field>

        {inputs.map(({ name, label, hint, type }) => (
            <Field key={name} data-invalid={!!errors[name]}>
                <FieldLabel htmlFor={`project-${name}`}>{label}</FieldLabel>
                <Input id={`project-${name}`} type={type ?? "text"} placeholder={hint} {...register(name)} />
                {errors[name] && <FieldError errors={[errors[name]]} />}
            </Field>
        ))}

        {texts.map(({ name, label, hint }) => (
            <Field key={name} data-invalid={!!errors[name]}>
                <FieldLabel htmlFor={`project-${name}`}>{label}</FieldLabel>
                <Textarea id={`project-${name}`} placeholder={hint} {...register(name)} />
                {errors[name] && <FieldError errors={[errors[name]]} />}
            </Field>
        ))}
    </fieldset>
);
