import docx
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls

def test():
    doc = docx.Document()
    section = doc.sections[0]
    footer = section.footer
    p = footer.paragraphs[0]
    r1 = p.add_run("KVG College of Engineering, Sullia | Dept. of CS&E | Page ")
    r1.font.name = "Times New Roman"
    r1.font.size = docx.shared.Pt(8.5)
    
    # Page field
    fld1 = parse_xml(f'<w:fldSimple {nsdecls("w")} w:instr="PAGE"/>')
    p._p.append(fld1)
    
    r2 = p.add_run(" of ")
    r2.font.name = "Times New Roman"
    r2.font.size = docx.shared.Pt(8.5)
    
    # Numpages field
    fld2 = parse_xml(f'<w:fldSimple {nsdecls("w")} w:instr="NUMPAGES"/>')
    p._p.append(fld2)
    
    doc.save("test_footer.docx")
    print("Success")

if __name__ == "__main__":
    test()
