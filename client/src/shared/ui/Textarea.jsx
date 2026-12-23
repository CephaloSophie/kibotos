import { cx } from './cx.js';
import { fieldBase } from './fieldBase.js';

export const Textarea = ({ className, ...rest }) => (
  <textarea className={cx(fieldBase, 'min-h-24 py-2.5 leading-relaxed', className)} {...rest} />
);
