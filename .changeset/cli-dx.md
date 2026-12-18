---
'@artui/cli': minor
---

`artui init` is a short wizard: it asks your framework (detected from `package.json`), where files go and which components to add, then adds them. `artui` without a command starts it, or shows a menu once the project is set up.

New commands: `artui update` brings installed components up to date, `artui diff` shows the changes line by line, `artui info` shows what is installed and what differs, and `artui list` shows every component.

`artui add` takes several components at once, `--all`, `--dry-run`, `--diff` and `--cwd`, and shows a list to pick from when you name none. It no longer replaces a file you changed: it asks first, and `--yes` keeps your version unless you pass `--overwrite`. A mistyped component or command gets a suggestion. `--version` prints the real version.

Breaking: `artui lint` is removed. It passed arguments that ESLint 8 and 9 both reject, so it could not pass on any project.

The docs now use `npx @artui/cli@latest`. `npx artui@latest` runs an unrelated package.
