import { forwardRef } from 'react';
import { cx } from './cx.js';
import { fieldBase } from './fieldBase.js';

export const Input = forwardRef(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cx(fieldBase, 'h-11', className)} {...rest} />;
});
