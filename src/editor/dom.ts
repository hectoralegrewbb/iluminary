/** Ayudas mínimas para armar la interfaz sin librerías. */

type Props = { class?: string; text?: string; title?: string; pressed?: boolean; disabled?: boolean; on?: () => void; label?: string };

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, p: Props = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (p.class) n.className = p.class;
  if (p.text !== undefined) n.textContent = p.text;
  if (p.title) n.title = p.title;
  if (p.label) n.setAttribute("aria-label", p.label);
  if (p.pressed !== undefined) n.setAttribute("aria-pressed", String(p.pressed));
  if (p.disabled) (n as unknown as HTMLButtonElement).disabled = true;
  if (p.on) n.addEventListener("click", p.on);
  n.append(...kids);
  return n;
}

export const button = (text: string, on: () => void, p: Props = {}) => el("button", { ...p, text, on });

export const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export function field(label: string, input: HTMLElement, value = ""): HTMLElement {
  return el("label", { class: "field" }, el("span", {}, label, value), input);
}

export function textInput(value: string, max: number, on: (v: string) => void, long = false): HTMLInputElement | HTMLTextAreaElement {
  const n = document.createElement(long ? "textarea" : "input");
  n.value = value;
  n.maxLength = max;
  n.addEventListener("input", () => on(n.value));
  return n;
}

export function selectInput(options: [string, string][], value: string, on: (v: string) => void): HTMLSelectElement {
  const n = document.createElement("select");
  for (const [v, label] of options) n.append(new Option(label, v, false, v === value));
  n.addEventListener("change", () => on(n.value));
  return n;
}

/** Barra deslizante con su valor a la vista. */
export function slider(label: string, value: number, [min, max, step]: [number, number, number], show: (v: number) => string, on: (v: number) => void): HTMLElement {
  const n = document.createElement("input");
  n.type = "range";
  n.min = String(min);
  n.max = String(max);
  n.step = String(step);
  n.value = String(value);
  const out = el("output", { text: show(value) });
  n.addEventListener("input", () => {
    out.textContent = show(Number(n.value));
    on(Number(n.value));
  });
  return el("label", { class: "field" }, el("span", {}, label, out), n);
}

export function checkbox(label: string, value: boolean, on: (v: boolean) => void): HTMLElement {
  const n = document.createElement("input");
  n.type = "checkbox";
  n.checked = value;
  n.addEventListener("change", () => on(n.checked));
  return el("label", { class: "check" }, n, label);
}
