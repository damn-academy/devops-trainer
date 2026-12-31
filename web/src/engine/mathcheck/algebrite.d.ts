// Algebrite ships without type declarations; the engine uses only run().
declare module 'algebrite' {
  const Algebrite: { run(s: string): string; clearAlgebraEnvironment(): void };
  export default Algebrite;
}
