declare module 'tesseract.js-core/tesseract-core-lstm.js' {
  interface Recognizer {
    Init(path: null, languages: string, mode: number): number
    SetImage(pointer: number, width: number, height: number, channels: number, stride: number): void
    SetSourceResolution(ppi: number): void
    GetUTF8Text(): string
    MeanTextConf(): number
    End(): void
  }
  interface Core {
    TessBaseAPI: new () => Recognizer
    FS: { writeFile(name: string, data: Uint8Array): void }
    HEAPU8: Uint8Array
    _malloc(n: number): number
    _free(pointer: number): void
    destroy(api: Recognizer): void
  }
  export default function initialize(options: { wasmBinary: ArrayBuffer }): Promise<Core>
}
