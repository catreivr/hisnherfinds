import { useEffect, useId, useRef } from 'react';
import { canRefract, refract } from '../lib/refraction.js';

export default function Glass({ className, children }) {
  const ref = useRef(null);
  const id = `lens-${useId().replace(/[^\w-]/g, '')}`;

  useEffect(() => (canRefract() ? refract(ref.current, id) : undefined), [id]);

  return <div ref={ref} className={`glass ${className}`}>{children}</div>;
}
