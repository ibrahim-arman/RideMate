import React from 'react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { FormField, Input, Select, Textarea } from '../components/ui/FormField';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Icon } from '../components/ui/Icon';

export default function StyleGuide() {
  return (
    <main className="container" style={{ padding: '48px 16px' }}>
      <h1 style={{ marginBottom: '32px' }}>RideMate Style Guide</h1>
      
      <section style={{ marginBottom: '48px' }}>
        <h2 style={{ marginBottom: '16px' }}>Colors & Tokens</h2>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <ColorSwatch color="var(--navy-900)" label="Navy 900" />
          <ColorSwatch color="var(--navy-700)" label="Navy 700" />
          <ColorSwatch color="var(--accent)" label="Accent" />
          <ColorSwatch color="var(--accent-soft)" label="Accent Soft" />
          <ColorSwatch color="var(--warn)" label="Warn" />
          <ColorSwatch color="var(--danger)" label="Danger" />
        </div>
      </section>

      <section style={{ marginBottom: '48px' }}>
        <h2 style={{ marginBottom: '16px' }}>Buttons</h2>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
          <Button variant="primary">Primary Button</Button>
          <Button variant="secondary">Secondary Button</Button>
          <Button variant="ghost">Ghost Button</Button>
          <Button variant="danger">Danger Button</Button>
          <Button loading>Loading</Button>
          <Button disabled>Disabled</Button>
        </div>
      </section>

      <section style={{ marginBottom: '48px' }}>
        <h2 style={{ marginBottom: '16px' }}>Forms</h2>
        <div style={{ maxWidth: '400px' }}>
          <FormField label="Email Address" required hint="Use your university email">
            <Input type="email" placeholder="student@alghazali.edu.pk" />
          </FormField>
          <FormField label="Department">
            <Select>
              <option>Computer Science</option>
              <option>Business Administration</option>
            </Select>
          </FormField>
          <FormField label="About You" error="Bio is too long">
            <Textarea placeholder="Tell us about yourself..." />
          </FormField>
        </div>
      </section>

      <section style={{ marginBottom: '48px' }}>
        <h2 style={{ marginBottom: '16px' }}>Cards & Badges</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '24px' }}>
          <Card>
            <h3>Standard Card</h3>
            <p style={{ margin: '8px 0', color: 'var(--text-muted)' }}>This is a card component with default padding.</p>
            <Badge variant="success">Verified</Badge>
          </Card>
          <Card padding="sm">
            <h3>Small Padding</h3>
            <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
              <StatusBadge status="open" />
              <StatusBadge status="pending" />
            </div>
          </Card>
        </div>
      </section>

      <section style={{ marginBottom: '48px' }}>
        <h2 style={{ marginBottom: '16px' }}>Icons</h2>
        <div style={{ display: 'flex', gap: '24px' }}>
          <Icon name="car" />
          <Icon name="search" />
          <Icon name="user" />
          <Icon name="plus" />
          <Icon name="menu" />
          <Icon name="arrowRight" />
        </div>
      </section>
    </main>
  );
}

function ColorSwatch({ color, label }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ width: '80px', height: '80px', backgroundColor: color, borderRadius: '8px', border: '1px solid var(--border)', marginBottom: '8px' }} />
      <span style={{ fontSize: '12px' }}>{label}</span>
    </div>
  );
}
