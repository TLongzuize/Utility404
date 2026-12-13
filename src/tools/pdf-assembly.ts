import { PDFArray, PDFDict, PDFHexString, PDFName, PDFString, type PDFDocument } from 'pdf-lib'

const key = PDFName.of
function reject(): never {
  throw new Error(
    'This PDF contains interactive or structured content that page assembly cannot safely preserve.',
  )
}

// Operate on the disposable input document before copyPages. Never copy a
// pointer back to the old page tree, a chained action or an orphaned tag.
export function prepareAssembly(doc: PDFDocument, portable: boolean) {
  const catalog = doc.catalog
  for (const name of [
    'AcroForm',
    'Names',
    'Dests',
    'OCProperties',
    'PageLabels',
    'Threads',
    'Collection',
    'OpenAction',
    'AA',
    'AF',
  ]) {
    if (catalog.has(key(name))) reject()
  }
  for (const name of ['StructTreeRoot', 'Outlines', 'MarkInfo']) {
    if (!catalog.has(key(name))) continue
    if (!portable || !(catalog.lookup(key(name)) instanceof PDFDict)) reject()
    catalog.delete(key(name))
  }
  for (const page of doc.getPages()) {
    if (page.node.has(key('AA')) || page.node.has(key('AF'))) reject()
    if (page.node.has(key('StructParents'))) {
      if (!portable) reject()
      page.node.delete(key('StructParents'))
    }
    const list = page.node.Annots()
    if (!list?.size()) continue
    if (!portable) reject()
    for (let i = 0; i < list.size(); i++) {
      const link = list.lookup(i, PDFDict)
      const action = link.lookup(key('A'))
      if (
        link.lookup(key('Subtype')) !== key('Link') ||
        !(link.lookup(key('Rect')) instanceof PDFArray) ||
        ['AA', 'Dest', 'AF', 'PA', 'OC'].some((k) => link.has(key(k))) ||
        !(action instanceof PDFDict) ||
        action.lookup(key('S')) !== key('URI') ||
        action.has(key('Next'))
      )
        reject()
      const uri = action.lookup(key('URI'))
      if (
        !(uri instanceof PDFString || uri instanceof PDFHexString) ||
        !/^https?:\/\//i.test(uri.decodeText()) ||
        !URL.canParse(uri.decodeText())
      )
        reject()
      link.delete(key('P'))
      link.delete(key('StructParent'))
    }
  }
}
