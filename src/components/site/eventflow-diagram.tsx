/* Drawn from the public repo: github.com/KineshLohar/eventflow-microservices-nestjs */

function Box({ x, y, w, h, title, lines = [], size }: { x: number; y: number; w: number; h: number; title: string; lines?: string[]; size: number }) {
  const first = y + h / 2 + size * 0.35 - (lines.length * size * 1.25) / 2;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="6" className="fill-night-sea stroke-pista" />
      <text x={x + w / 2} y={first} textAnchor="middle" fontSize={size} fontWeight="700" className="fill-lime-wash">
        {title}
      </text>
      {lines.map((line, i) => (
        <text key={line} x={x + w / 2} y={first + (i + 1) * size * 1.25} textAnchor="middle" fontSize={size * 0.88} className="fill-sea-mist">
          {line}
        </text>
      ))}
    </g>
  );
}

const summary =
  "Requests go from the browser to an API gateway, then over HTTP to the auth, events or tickets service. The three services share one PostgreSQL database and publish events to Kafka. The notifications service reads ticket purchases, ticket cancellations and new registrations from Kafka and sends the emails.";

export function EventFlowDiagram({ id }: { id: string }) {
  const svg = {
    role: "img",
    "aria-label": `EventFlow architecture. ${summary}`,
    strokeWidth: 2,
  } as const;
  const arrows = (paths: string) =>
    paths.split("|").map((d) => <path key={d} d={d} className="stroke-peach-plaster" fill="none" markerEnd={`url(#${id}-head)`} />);

  return (
    <div className="@container rounded-tl-[4rem] bg-wet-stone p-3 sm:p-6">
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <marker id={`${id}-head`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10Z" className="fill-peach-plaster" />
          </marker>
        </defs>
      </svg>

      <svg viewBox="0 0 960 570" className="hidden w-full @xl:block" {...svg}>
        <Box x={30} y={20} w={220} h={70} title="Browser" size={22} />
        <Box x={370} y={20} w={220} h={70} title="API gateway" size={22} />
        {arrows("M252 55H366|M480 92V166|M480 122H160V166|M480 122H800V166")}
        <text x="309" y="42" textAnchor="middle" fontSize="19" className="fill-sea-mist">HTTP</text>

        <Box x={50} y={170} w={220} h={84} title="Auth" lines={["users and roles"]} size={22} />
        <Box x={370} y={170} w={220} h={84} title="Events" lines={["dates and capacity"]} size={22} />
        <Box x={690} y={170} w={220} h={84} title="Tickets" lines={["sales and check-in"]} size={22} />
        <path d="M160 256V296M480 256V296M800 256V296" className="stroke-pista" />
        <Box x={50} y={298} w={860} h={58} title="One PostgreSQL database" size={22} />
        <rect x="30" y="150" width="900" height="226" rx="10" fill="none" strokeDasharray="0 7" strokeLinecap="round" strokeWidth="3" className="stroke-sea-mist" />

        {arrows("M195 378V424|M362 490H416|M642 490H696")}
        <text x="212" y="409" fontSize="19" className="fill-sea-mist">Events are published to Kafka</text>
        <Box x={30} y={428} w={330} h={124} title="Kafka" lines={["ticket.purchased", "ticket.cancelled", "user.registered"]} size={21} />
        <Box x={420} y={455} w={220} h={70} title="Notifications" size={22} />
        <Box x={700} y={455} w={220} h={70} title="Email" size={22} />
      </svg>

      <svg viewBox="0 0 340 700" className="mx-auto w-full max-w-sm @xl:hidden" {...svg}>
        <Box x={80} y={6} w={180} h={50} title="Browser" size={17} />
        {arrows("M170 58V94")}
        <text x="182" y="82" fontSize="15" className="fill-sea-mist">HTTP</text>
        <Box x={80} y={98} w={180} h={50} title="API gateway" size={17} />
        {arrows("M170 150V206|M170 174H60V206|M170 174H280V206")}

        <rect x="4" y="192" width="332" height="162" rx="8" fill="none" strokeDasharray="0 6" strokeLinecap="round" strokeWidth="2.5" className="stroke-sea-mist" />
        <Box x={14} y={210} w={92} h={50} title="Auth" size={17} />
        <Box x={124} y={210} w={92} h={50} title="Events" size={17} />
        <Box x={234} y={210} w={92} h={50} title="Tickets" size={17} />
        <path d="M60 262V288M170 262V288M280 262V288" className="stroke-pista" />
        <Box x={14} y={290} w={312} h={50} title="One PostgreSQL database" size={17} />

        {arrows("M170 356V396|M170 512V550|M170 604V642")}
        <text x="182" y="381" fontSize="15" className="fill-sea-mist">publish events</text>
        <Box x={60} y={400} w={220} h={110} title="Kafka" lines={["ticket.purchased", "ticket.cancelled", "user.registered"]} size={17} />
        <Box x={80} y={554} w={180} h={50} title="Notifications" size={17} />
        <Box x={80} y={646} w={180} h={50} title="Email" size={17} />
      </svg>
    </div>
  );
}
