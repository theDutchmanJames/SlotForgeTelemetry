// Shapes shared by the calculation models in renderer/.

/** One value a form asks for, as the models describe it (label, kind and limits). */
interface ModelField {
  label: string;
  /** 'number', 'text', 'textarea', 'select' or 'hidden'. */
  type: string;
  min?: number;
  max?: number;
  /** For a select: 'value|Label' strings. */
  options?: string[];
  /** The value a new setup starts with. */
  default?: string;
  example?: string;
  /** A line of help shown under the field. */
  help?: string;
  /** The range the number box suggests while typing (the accepted range is min and max). */
  inputMin?: number;
  inputMax?: number;
}
