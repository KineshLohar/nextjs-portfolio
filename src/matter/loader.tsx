import "./loader.css";

/**
 * Runs before the first paint. The loader only appears on the first page of a visit, if that page has the matter on it.
 * Any error takes it away again, and so does the clock in loader.css. Without scripts it never appears.
 */
const show = `(()=>{const load=document.getElementById("load");try{
if(!sessionStorage.visited&&location.pathname==="/"&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
load.hidden=false;const skip=()=>{load.hidden=true};addEventListener("error",skip,{once:true,capture:true});addEventListener("unhandledrejection",skip,{once:true})}
sessionStorage.visited=1}catch{}})()`;

/** Covers the page while the matter gets ready. The page itself is complete below it. */
export function Loader() {
  return (
    <>
      <div id="load" role="status" hidden suppressHydrationWarning>
        <div className="tiles" aria-hidden="true">
          {Array.from({ length: 112 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
        <div className="core">
          <div className="eye" aria-hidden="true" />
          <div className="bar" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => (
              <i key={i} suppressHydrationWarning />
            ))}
          </div>
          <p suppressHydrationWarning>Gathering blocks</p>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: show }} />
    </>
  );
}
