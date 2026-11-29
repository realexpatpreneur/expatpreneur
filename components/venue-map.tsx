// A map of where an event is, from the place written on it: the venue for
// everybody, the full address only for people allowed to see it. No key
// or account is needed for the embedded map.
export function VenueMap({ query, className = "" }: { query: string; className?: string }) {
  const q = encodeURIComponent(query);
  return (
    <div className={`venuemap ${className}`}>
      <iframe
        title={`Map of ${query}`}
        src={`https://maps.google.com/maps?q=${q}&z=15&output=embed`}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <div className="venuemap-do">
        <span>{query}</span>
        <a href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noreferrer">
          Google Maps
        </a>
        <a href={`https://maps.apple.com/?q=${q}`} target="_blank" rel="noreferrer">
          Apple Maps
        </a>
      </div>
    </div>
  );
}
