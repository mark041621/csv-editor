declare module 'chardet' {
  // lightweight declarations used in this project
  function detect(input: Buffer | string): string | null;
  namespace chardet {
    export { detect };
  }
  export default chardet;
}
