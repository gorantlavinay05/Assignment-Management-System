import { Card } from '../components/ui/index.js';

export default function SectionPlaceholderPage({ title, description }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-ink-muted mt-1">{description}</p>
        )}
      </div>

      <Card title="Foundation Ready" subtitle="Feature implementation scheduled for Step 3">
        <p className="text-sm text-ink-muted">
          Routing, authentication context, layout shell, and design tokens are active for this workspace section.
        </p>
      </Card>
    </div>
  );
}
