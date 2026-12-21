/**
 * Compile-time checks shared by the React and Vue layers. They only bite on
 * literals (`accept=".pdf,image/*"`); a value of type `string` passes and is
 * checked by the element at runtime.
 */

/**
 * `accept` with every comma-separated token an extension with its dot
 * (".pdf") or a MIME type ("application/pdf", "image/*"). A literal with
 * another token becomes a message the caller sees in the error.
 */
export type FileUploadAccept<S extends string> = string extends S
  ? S
  : [FirstBadToken<S>] extends [never]
    ? S
    : `"${FirstBadToken<S>}" is not an extension or a MIME type. Write ".pdf" or "image/*".`;

/** `maxFiles` only with `multiple`: an input without it takes one file. */
export type FileUploadCountProps =
  | {
      /** Lets the person choose more than one file. */
      multiple: true;
      /** The most files the input keeps; the rest are listed as refused. */
      maxFiles?: number;
    }
  | { multiple?: false; maxFiles?: never };

type FirstBadToken<S extends string> = S extends `${infer Head},${infer Rest}`
  ? IsAcceptToken<Trim<Head>> extends true
    ? FirstBadToken<Rest>
    : Trim<Head>
  : IsAcceptToken<Trim<S>> extends true
    ? never
    : Trim<S>;

type IsAcceptToken<T extends string> = T extends `${string} ${string}`
  ? false
  : T extends `.${infer Extension}`
    ? Extension extends '' | `${string}/${string}`
      ? false
      : true
    : T extends `${infer Type}/${infer Subtype}`
      ? Type extends ''
        ? false
        : Subtype extends '' | `${string}/${string}`
          ? false
          : true
      : false;

type Trim<S extends string> = S extends ` ${infer Rest}` ? Trim<Rest> : S extends `${infer Rest} ` ? Trim<Rest> : S;
