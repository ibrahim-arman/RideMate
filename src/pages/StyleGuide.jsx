import React, { useState } from 'react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { FormField, Input, Select, Textarea } from '../components/ui/FormField';
import { Badge, StatusBadge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { Modal } from '../components/ui/Modal';
import { Skeleton } from '../components/ui/Skeleton';
import { Icon } from '../components/ui/Icon';
import './StyleGuide.css';

const SURFACE_TOKENS = [
  { token: 'var(--bg)', label: 'Canvas', hex: '#07080F' },
  { token: 'var(--bg-elevated)', label: 'Elevated', hex: '#0D101D' },
  { token: 'var(--surface-solid)', label: 'Surface Solid', hex: '#111526' },
  { token: 'var(--accent)', label: 'Accent Cyan', hex: '#38BDF8' },
  { token: 'var(--accent-violet)', label: 'Violet', hex: '#8B5CF6' },
  { token: 'var(--accent-pink)', label: 'Pink', hex: '#EC4899' },
  { token: 'var(--success)', label: 'Success', hex: '#34D399' },
  { token: 'var(--warn)', label: 'Warn', hex: '#FBBF24' },
  { token: 'var(--danger)', label: 'Danger', hex: '#FB7185' },
];

const GRADIENT_TOKENS = [
  { token: 'var(--gradient-primary)', label: 'Primary Gradient' },
  { token: 'var(--gradient-secondary)', label: 'Secondary Gradient' },
  { token: 'var(--gradient-subtle)', label: 'Subtle Glass Gradient' },
];

export default function StyleGuide() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <main className="styleguide-page">
      <header className="sg-header">
        <Badge variant="info">Design System · Dark Theme</Badge>
        <h1>RideMate Style Guide</h1>
        <p>
          Core design tokens, fluid typography, glass surfaces, gradients, and reusable UI primitives.
        </p>
      </header>

      <section className="sg-section">
        <h2>Colors &amp; Gradients</h2>
        <div className="sg-swatch-grid">
          {SURFACE_TOKENS.map((item) => (
            <ColorSwatch key={item.label} color={item.token} label={item.label} meta={item.hex} />
          ))}
        </div>
        <div className="sg-gradient-grid">
          {GRADIENT_TOKENS.map((item) => (
            <div key={item.label} className="sg-gradient-card">
              <div className="sg-gradient-preview" style={{ background: item.token }} />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="sg-section">
        <h2>Typography Scale</h2>
        <Card className="sg-type-card">
          <div className="sg-type-row">
            <span className="sg-type-label">--text-display</span>
            <span className="sg-type-display">Campus rides, together</span>
          </div>
          <div className="sg-type-row">
            <span className="sg-type-label">--text-xl</span>
            <span className="sg-type-xl">Plus Jakarta Sans Display</span>
          </div>
          <div className="sg-type-row">
            <span className="sg-type-label">--text-base</span>
            <span className="sg-type-base">Inter body copy calibrated for WCAG AA dark-surface legibility.</span>
          </div>
          <div className="sg-type-row">
            <span className="sg-type-label">--text-xs</span>
            <span className="sg-type-xs">Muted metadata and helper captions</span>
          </div>
        </Card>
      </section>

      <section className="sg-section">
        <h2>Buttons</h2>
        <div className="sg-row">
          <Button variant="primary">Primary Button</Button>
          <Button variant="secondary">Secondary Button</Button>
          <Button variant="ghost">Ghost Button</Button>
          <Button variant="danger">Danger Button</Button>
          <Button loading>Loading</Button>
          <Button disabled>Disabled</Button>
        </div>
      </section>

      <section className="sg-section">
        <h2>Forms &amp; States</h2>
        <Card className="sg-form-card">
          <FormField label="Email Address" required hint="Use your university email">
            <Input type="email" placeholder="student@alghazali.edu.pk" />
          </FormField>
          <FormField label="Department">
            <Select>
              <option>Computer Science</option>
              <option>Business Administration</option>
            </Select>
          </FormField>
          <FormField label="Disabled Field" hint="Read-only preview">
            <Input type="text" value="Disabled input state" disabled readOnly />
          </FormField>
          <FormField label="About You" error="Bio is too long">
            <Textarea placeholder="Tell us about yourself..." />
          </FormField>
        </Card>
      </section>

      <section className="sg-section">
        <h2>Cards, Badges, Avatars &amp; Alerts</h2>
        <div className="sg-card-grid">
          <Card>
            <h3>Standard Glass Card</h3>
            <p className="sg-card-copy">
              Translucent dark glass surface with subtle 1px border and inner highlight.
            </p>
            <div className="sg-row">
              <Badge variant="success">Verified</Badge>
              <Badge variant="info">Preview</Badge>
            </div>
          </Card>

          <Card padding="sm">
            <h3>Status Badges &amp; Avatars</h3>
            <div className="sg-row" style={{ marginTop: '12px' }}>
              <StatusBadge status="open" />
              <StatusBadge status="pending" />
              <StatusBadge status="cancelled" />
            </div>
            <div className="sg-row" style={{ marginTop: '16px' }}>
              <Avatar name="Amina Tariq" size="sm" />
              <Avatar name="Bilal Khan" size="md" />
              <Avatar name="Sara Ali" size="lg" />
            </div>
          </Card>

          <Card>
            <h3>Skeleton &amp; Modal</h3>
            <div className="sg-skeleton-stack">
              <Skeleton width="70%" height="14px" />
              <Skeleton width="100%" height="12px" />
              <Skeleton width="48%" height="12px" />
            </div>
            <div style={{ marginTop: '16px' }}>
              <Button variant="secondary" size="sm" onClick={() => setModalOpen(true)}>
                Open Modal Preview
              </Button>
            </div>
          </Card>
        </div>

        <div className="sg-alert-grid">
          <div className="sg-alert sg-alert-info" role="status">
            <strong>Info alert:</strong> Glass surface with subtle cyan border for guidance.
          </div>
          <div className="sg-alert sg-alert-warn" role="status">
            <strong>Setup notice:</strong> Example warning banner matching missing-env guidance.
          </div>
          <div className="sg-alert sg-alert-error" role="alert">
            <strong>Error alert:</strong> Clear inline feedback for form or request errors.
          </div>
        </div>
      </section>

      <section className="sg-section">
        <h2>Icons</h2>
        <div className="sg-icon-row">
          <span className="sg-icon-chip"><Icon name="car" size={20} /></span>
          <span className="sg-icon-chip"><Icon name="search" size={20} /></span>
          <span className="sg-icon-chip"><Icon name="user" size={20} /></span>
          <span className="sg-icon-chip"><Icon name="plus" size={20} /></span>
          <span className="sg-icon-chip"><Icon name="menu" size={20} /></span>
          <span className="sg-icon-chip"><Icon name="arrowRight" size={20} /></span>
        </div>
      </section>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Modal Component Preview"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={() => setModalOpen(false)}>
              Confirm
            </Button>
          </>
        }
      >
        <p>
          This dialog demonstrates the dark glass modal styling, focus trapping, and Escape key support.
        </p>
      </Modal>
    </main>
  );
}

function ColorSwatch({ color, label, meta }) {
  return (
    <div className="sg-swatch">
      <div className="sg-swatch-box" style={{ backgroundColor: color }} />
      <span className="sg-swatch-label">{label}</span>
      <span className="sg-swatch-meta">{meta}</span>
    </div>
  );
}
