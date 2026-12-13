import { lazy, useEffect, type ComponentProps } from 'react';
import { Button } from '../components/ui/button';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import type ParentPhone from './ParentPhone';

const retryKey = 'sats-family/reloading';
type Props = ComponentProps<typeof ParentPhone> & { canRefresh: boolean };

function Unavailable({ close, canRefresh }: Props) {
  useEffect(() => {
    // A home-screen app left open during a release can request an old chunk.
    // Only retry automatically on a parent-only device, once per tab.
    if (!canRefresh || !navigator.onLine || location.hash !== '#parent') return;
    try {
      if (sessionStorage.getItem(retryKey)) return;
      sessionStorage.setItem(retryKey, '1');
    } catch { return; }
    location.reload();
  }, [canRefresh]);

  return <div className="page family-phone">
    <Card role="alert">
      <CardTitle>Family Hub couldn’t load</CardTitle>
      <CardDescription>Check your connection, then reload to get the latest version. Your saved work and family links are still here.</CardDescription>
      <div className="flex flex-wrap gap-3">
        <Button variant="primary" onClick={() => location.reload()}>Reload Family Hub</Button>
        <Button onClick={close}>Back to practice</Button>
      </div>
    </Card>
  </div>;
}

// Retry the document rather than the same cached, rejected import. The
// recovery screen must be part of the main bundle, independent of Firebase.
export const FamilyEntry = lazy<React.ComponentType<Props>>(async () => {
  try {
    const module = await import('./ParentPhone');
    try { sessionStorage.removeItem(retryKey); } catch { /* restricted storage */ }
    return module;
  } catch (error) {
    if (!(error instanceof TypeError) || !/module script|dynamically imported module|importing a module|module import/i.test(error.message)) throw error;
    return { default: Unavailable };
  }
});
