import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { IconComponent } from './icon.component';

describe('IconComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [IconComponent] });
  });

  it('renders an SVG with the given name and size', () => {
    const fixture = TestBed.createComponent(IconComponent);
    fixture.componentRef.setInput('name', 'scan');
    fixture.componentRef.setInput('size', 18);
    fixture.detectChanges();
    const svg = fixture.nativeElement.querySelector('svg') as SVGElement;
    expect(svg).not.toBeNull();
    expect(svg.getAttribute('width')).toBe('18');
    expect(svg.getAttribute('height')).toBe('18');
    expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    const paths = svg.querySelectorAll('path');
    expect(paths.length).toBeGreaterThan(0);
  });

  it('uses the given stroke width on outline paths', () => {
    const fixture = TestBed.createComponent(IconComponent);
    fixture.componentRef.setInput('name', 'check');
    fixture.componentRef.setInput('stroke', 2.5);
    fixture.detectChanges();
    const path = fixture.nativeElement.querySelector('path') as SVGPathElement;
    expect(path.getAttribute('stroke-width')).toBe('2.5');
    expect(path.getAttribute('stroke')).toBe('currentColor');
    expect(path.getAttribute('fill')).toBe('none');
  });

  it('renders raw filled segments for the Google logo with their own colors', () => {
    const fixture = TestBed.createComponent(IconComponent);
    fixture.componentRef.setInput('name', 'google');
    fixture.detectChanges();
    const paths = fixture.nativeElement.querySelectorAll('path');
    expect(paths.length).toBe(4);
    expect(paths[0].getAttribute('fill')).toBe('#4285F4');
    expect(paths[1].getAttribute('fill')).toBe('#34A853');
    expect(paths[2].getAttribute('fill')).toBe('#FBBC04');
    expect(paths[3].getAttribute('fill')).toBe('#EA4335');
    expect(paths[0].getAttribute('stroke')).toBe('none');
  });

  it('renders mixed circle + path icons (search) in the right order', () => {
    const fixture = TestBed.createComponent(IconComponent);
    fixture.componentRef.setInput('name', 'search');
    fixture.detectChanges();
    const svg = fixture.nativeElement.querySelector('svg') as SVGElement;
    expect(svg.querySelector('circle')).not.toBeNull();
    expect(svg.querySelectorAll('path').length).toBe(1);
  });

  it('renders an empty svg when given an unknown name', () => {
    const fixture = TestBed.createComponent(IconComponent);
    // Force an unknown name through the typed input.
    fixture.componentRef.setInput(
      'name',
      'not-a-real-icon' as unknown as 'scan',
    );
    fixture.detectChanges();
    const svg = fixture.nativeElement.querySelector('svg') as SVGElement;
    expect(svg).not.toBeNull();
    expect(svg.children.length).toBe(0);
  });

  it('exposes role=img + aria-label when a label is supplied', () => {
    const fixture = TestBed.createComponent(IconComponent);
    fixture.componentRef.setInput('name', 'trash');
    fixture.componentRef.setInput('label', 'Delete item');
    fixture.detectChanges();
    const svg = fixture.nativeElement.querySelector('svg') as SVGElement;
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('Delete item');
    expect(svg.getAttribute('aria-hidden')).toBeNull();
  });

  it('defaults to aria-hidden=true (decorative)', () => {
    const fixture = TestBed.createComponent(IconComponent);
    fixture.componentRef.setInput('name', 'fridge');
    fixture.detectChanges();
    const svg = fixture.nativeElement.querySelector('svg') as SVGElement;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
  });
});
