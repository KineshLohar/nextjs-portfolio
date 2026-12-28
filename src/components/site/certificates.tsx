import type { EducationCertificationsData } from "@/types/education-certification.types";

/** Certificates and achievements. The saved dates are upload dates, so they are not shown. */
export function Certificates({ data, detailed }: { data: EducationCertificationsData; detailed?: boolean }) {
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
        <li key={item._id} className="break-inside-avoid">
          {item.link ? (
            <a href={item.link} className="prose-link">
              {item.title}
            </a>
          ) : (
            item.title
          )}
          {/* The short descriptions only name who issued the certificate. */}
          {(detailed || item.description.length < 40) && <span className="block text-sea-mist">{item.description}</span>}
        </li>
      ))}
    </ul>
  );
}
