import { defineElement } from '../../lib/artui-element';
import { ArtuiMenuElement } from './dropdown-menu-element';

/**
 * `<artui-menubar>` around several menu buttons, an application menubar
 * (File, Edit, View) that is one Tab stop:
 *
 * ```html
 * <artui-menubar aria-label="Document">
 *   <button type="button" commandfor="file" command="toggle-popover">File</button>
 *   <div id="file" popover>
 *     <div focusgroup="menu nomemory">…</div>
 *   </div>
 *   <button type="button" commandfor="edit" command="toggle-popover">Edit</button>
 *   <div id="edit" popover>…</div>
 * </artui-menubar>
 * ```
 *
 * Each menu works as in `<artui-menu>`. The element makes the host the
 * menubar and the buttons its items, with one of them in the Tab order.
 * Left and Right move between the buttons, and from inside a menu to the
 * next one; once a menu is open, focusing or pointing at another button
 * switches to its menu.
 */
export class ArtuiMenubarElement extends ArtuiMenuElement {
  protected override get isBar(): boolean {
    return true;
  }
}

defineElement('artui-menubar', ArtuiMenubarElement);
