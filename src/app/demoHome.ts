// Client and expert demos go to separate testers, so recovery screens inside one demo lead
// back to that demo rather than to the role choice (which links to both).
export function demoHomeFor(location: { pathname: string; search: string }): string | null {
  if (location.pathname.startsWith('/client')) return '/client'
  const faqFor = location.pathname.startsWith('/faq') ? new URLSearchParams(location.search).get('for') : null
  if (faqFor === 'client') return '/client'
  if (faqFor === 'expert') return '/expert'
  if (location.pathname.startsWith('/expert')) return '/expert'
  return null
}
