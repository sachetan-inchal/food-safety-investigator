'use client';

export default function NewspaperHeader({ edition, headline, decorative }) {
  if (!edition) return null;

  const titleStyle = {
    textTransform: headline?.transform || 'uppercase',
    fontStyle: headline?.fontStyle || 'normal',
    letterSpacing: headline?.letterSpacing || '0.08em',
    fontWeight: headline?.fontWeight || 900,
  };

  return (
    <header className="masthead animate-fade-in" id="newspaper-header">
      <div className="masthead-edition">
        <span>Vol. {edition.volume} — No. {edition.number}</span>
        <span>{decorative?.ornament} {decorative?.ornament} {decorative?.ornament}</span>
        <span>{edition.date}</span>
      </div>
      <hr className="masthead-rule" />
      <h1 className="masthead-title" style={titleStyle}>
        {edition.name}
      </h1>
      <p className="masthead-tagline">{edition.tagline}</p>
      <hr className="masthead-rule" />
    </header>
  );
}
