import './globals.css';

export const metadata = {
  title: 'Food Investigation Bureau — Procedural Investigative Dashboard',
  description: 'An interactive, procedurally generated newspaper-style dashboard for food analysis. Explore ingredients, health risks, organ impacts, knowledge graphs, and healthy alternatives.',
  keywords: ['food analysis', 'nutrition', 'health', 'ingredients', 'knowledge graph', 'dashboard'],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🔬</text></svg>" />
      </head>
      <body suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
