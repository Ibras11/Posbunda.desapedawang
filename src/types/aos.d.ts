declare module "aos" {
  interface AOSOptions {
    offset?: number;
    delay?: number;
    duration?: number;
    easing?: string;
    once?: boolean;
    mirror?: boolean;
    anchorPlacement?: string;
    disable?:
      | boolean
      | string
      | ((element: HTMLElement) => boolean);
    startEvent?: string;
    initClassName?: string;
    animatedClassName?: string;
    useClassNames?: boolean;
    disableMutationObserver?: boolean;
    debounceDelay?: number;
    throttleDelay?: number;
  }

  function init(options?: AOSOptions): void;
  function refresh(): void;
  function refreshHard(): void;

  const aos: { init: typeof init; refresh: typeof refresh; refreshHard: typeof refreshHard };
  export default aos;
  export { init, refresh, refreshHard, AOSOptions };
}
