import xml.etree.ElementTree as ET

tree = ET.parse('docx_temp/word/document.xml')
root = tree.getroot()

text = []
for paragraph in root.findall('.//{http://schemas.openxmlformats.org/wordprocessingml/2006/main}p'):
    paragraph_text = "".join(node.text for node in paragraph.iter() if node.text is not None)
    if paragraph_text:
        text.append(paragraph_text)
    else:
        text.append('') # Add an empty line for paragraphs with no text

with open('prd.txt', 'w', encoding='utf-8') as f:
    f.write("\n".join(text))
print("Extraction complete.")
