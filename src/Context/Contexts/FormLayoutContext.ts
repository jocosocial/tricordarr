import {createContext} from 'react';

/**
 * Which form-layout owner an element is rendered inside. `FormView` is the only owner of form spacing, so a
 * `FormView` inside a `PaddedContentView` (or the reverse) doubles the inset. Both publish a flag here so the
 * other can warn about it in development.
 */
export interface FormLayoutContextType {
  insidePaddedContentView: boolean;
  insideFormView: boolean;
}

export const FormLayoutContext = createContext<FormLayoutContextType>({
  insidePaddedContentView: false,
  insideFormView: false,
});
