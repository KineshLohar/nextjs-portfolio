import type { EducationCertificationsData } from "@/types/education-certification.types";

/** Certificates and achievements. The saved dates are upload dates, so they are not shown. */
export function Certificates({ data }: { data: EducationCertificationsData }) {
  const items = [
    ...data.achievements,
    ...data.onlineCertificates,
    ...data.professionalCertificates,
    ...data.institutionalCertificates,
    ...data.otherCertificates,
  ];

  return (
    <ul className="max-w-[70ch] space-y-3 text-base">
      {items.map((item) => (
        <li key={item._id} data-item={item.type === "Achievements" ? "test" : "certificate"} className="break-inside-avoid">
          {item.link ? (
            <a href={item.link} className="prose-link">
              {item.title}
            </a>
          ) : (
            item.title
          )}
          <span className="block text-ink-soft">{item.description}</span>
        </li>
      ))}
    </ul>
  );
}
