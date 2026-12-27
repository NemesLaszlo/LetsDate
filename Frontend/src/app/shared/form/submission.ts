import { FieldTree, FormSubmitOptions } from '@angular/forms/signals';
import { toAppError } from '../../core/http/app-error';

/**
 * How every form is sent. Errors of the server go to their fields, others to the form (`<app-form-error>`), and an
 * invalid form gets the focus on its first wrong field.
 *
 *     readonly form = form(this.model, rules, { submission: submission((value) => this.api.save(value)) });
 */
export function submission<T extends object>(
  send: (value: T) => Promise<unknown>,
): FormSubmitOptions<T, unknown> {
  return {
    action: async (form) => {
      const tree = form as unknown as FieldTree<T>;
      try {
        await send(tree().value());
        return undefined;
      } catch (thrown) {
        const { fields, text: message } = toAppError(thrown);
        const known = Object.entries(fields).flatMap(([name, problem]) => {
          const fieldTree = findField(tree, name);
          return fieldTree ? [{ kind: 'server', message: problem, fieldTree }] : [];
        });
        return known.length > 0 ? known : { kind: 'server', message };
      }
    },
    onInvalid: (form) => form().errorSummary()[0]?.fieldTree().focusBoundControl(),
  };
}

type Children = Record<string, FieldTree<unknown>>;

/** The field with this name, also inside a group of the form such as `details`. */
function findField<T extends object>(tree: FieldTree<T>, name: string): FieldTree<unknown> | null {
  const children = tree as unknown as Children;
  for (const [key, value] of Object.entries(tree().value() as object)) {
    if (key === name) return children[key];
    if (typeof value === 'object' && value !== null && name in value) {
      return (children[key] as unknown as Children)[name];
    }
  }
  return null;
}
