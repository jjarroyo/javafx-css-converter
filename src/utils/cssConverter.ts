import css from 'css';

function convertUnits(value: string): string {
  if (!value) return value;
  // Convert rem to px (1rem = 16px)
  return value.replace(/(-?\d*\.?\d+)rem/g, (match, p1) => {
    return `${parseFloat(p1) * 16}px`;
  });
}

function invertValue(value: string): string {
  if (!value) return value;
  return value.replace(/(-?\d*\.?\d+)(px|em|%|pt)?/g, (match, p1, p2) => {
    const num = parseFloat(p1);
    if (isNaN(num)) return match;
    return num === 0 ? `0${p2 || ''}` : `${-num}${p2 || ''}`;
  });
}

function convertBoxShadow(value: string): string {
  if (value === 'none') return 'none';
  if (value.startsWith('-')) return value; // Es una variable de JavaFX
  
  // Convertir rgb(r g b / a) de Tailwind a rgba(r, g, b, a)
  let s = value.replace(/rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*\/\s*([\d.]+)\s*\)/g, 'rgba($1, $2, $3, $4)');
  
  let color = 'black';
  const hexRgbaMatch = s.match(/(rgba?\([^)]+\)|#[0-9a-fA-F]{3,8})/);
  if (hexRgbaMatch) {
    color = hexRgbaMatch[0];
    s = s.replace(color, '').trim();
  } else {
    // Buscar una palabra de color si no hay hex/rgba
    const words = s.split(/\s+/).filter(w => !w.match(/^-?\d/) && w !== 'inset');
    if (words.length > 0) {
      color = words[0];
      s = s.replace(color, '').trim();
    }
  }
  
  const parts = s.split(/\s+/).filter(p => p !== 'inset' && p !== '');
  const x = parseFloat(parts[0]) || 0;
  const y = parseFloat(parts[1]) || 0;
  const blur = parseFloat(parts[2]) || 0;
  // JavaFX dropshadow: dropshadow(blur-type, color, radius, spread, offsetX, offsetY)
  // El spread en CSS es en px, en JavaFX es 0.0 - 1.0. Usamos 0 por defecto para evitar errores.
  
  return `dropshadow(gaussian, ${color}, ${blur}, 0, ${x}, ${y})`;
}

export function convertCssToJavaFX(cssString: string): string {
  try {
    const ast = css.parse(cssString, { silent: false });
    
    if (!ast.stylesheet) {
      return '';
    }

    // Filter out @media rules and sanitize selectors for JavaFX
    ast.stylesheet.rules = ast.stylesheet.rules.filter((rule: any) => {
      if (rule.type === 'media') return false;
      if (rule.type === 'rule' && rule.selectors) {
        rule.selectors = rule.selectors
          .filter((sel: string) => !sel.includes('::before') && !sel.includes('::after'))
          .map((sel: string) => {
            let s = sel.replace(/:root/g, '.root');
            // Convert attribute selectors like [data-bs-theme=dark] to .dark
            s = s.replace(/\[[a-zA-Z0-9_-]+=(['"]?)([a-zA-Z0-9_-]+)\1\]/g, '.$2');
            return s;
          });
        if (rule.selectors.length === 0) return false;
      }
      return true;
    });

    ast.stylesheet.rules.forEach((rule: any) => {
      if (rule.type === 'rule') {
        const newDeclarations: any[] = [];
        
        rule.declarations?.forEach((decl: any) => {
          if (decl.type === 'comment') {
            newDeclarations.push(decl);
            return;
          }
          if (decl.type !== 'declaration') return;
          
          const prop = decl.property;
          let val = decl.value;

          // Convertir var(--nombre) a -nombre (sintaxis de variables en JavaFX)
          if (val) {
            val = val.replace(/var\(--([a-zA-Z0-9_-]+)\)/g, '-$1');
            val = convertUnits(val); // Convertir rem a px en todos los valores
          }

          // Convertir definiciones de variables --nombre a -nombre
          if (prop.startsWith('--')) {
            const newProp = '-' + prop.substring(2);
            
            // Si la variable parece ser una sombra, la convertimos a dropshadow
            if (prop.includes('shadow') && val !== 'none' && !val.startsWith('-')) {
              val = convertBoxShadow(val);
            }
            
            newDeclarations.push({ type: 'declaration', property: newProp, value: val });
            return;
          }

          switch (prop) {
            case 'color':
              newDeclarations.push({ type: 'declaration', property: '-fx-text-fill', value: val });
              break;
            case 'background-color':
              newDeclarations.push({ type: 'declaration', property: '-fx-background-color', value: val });
              break;
            case 'background-image':
              if (val.includes('linear-gradient') || val.includes('radial-gradient')) {
                newDeclarations.push({ type: 'declaration', property: '-fx-background-color', value: val });
              } else if (val.includes('url(')) {
                newDeclarations.push({ type: 'declaration', property: '-fx-background-image', value: val });
              }
              break;
            case 'background':
              if (val.includes('linear-gradient') || val.includes('radial-gradient')) {
                newDeclarations.push({ type: 'declaration', property: '-fx-background-color', value: val });
              } else if (val.includes('url(')) {
                newDeclarations.push({ type: 'declaration', property: '-fx-background-image', value: val });
              } else {
                newDeclarations.push({ type: 'declaration', property: '-fx-background-color', value: val });
              }
              break;
            case 'font-family':
              newDeclarations.push({ type: 'declaration', property: '-fx-font-family', value: val });
              break;
            case 'font-size':
              newDeclarations.push({ type: 'declaration', property: '-fx-font-size', value: val });
              break;
            case 'font-weight':
              newDeclarations.push({ type: 'declaration', property: '-fx-font-weight', value: val });
              break;
            case 'font-style':
              newDeclarations.push({ type: 'declaration', property: '-fx-font-style', value: val });
              break;
            case 'padding':
            case 'padding-top':
            case 'padding-right':
            case 'padding-bottom':
            case 'padding-left':
              newDeclarations.push({ type: 'declaration', property: `-fx-${prop}`, value: val });
              break;
            case 'width':
              newDeclarations.push({ type: 'declaration', property: '-fx-pref-width', value: val });
              newDeclarations.push({ type: 'declaration', property: '-fx-min-width', value: val });
              newDeclarations.push({ type: 'declaration', property: '-fx-max-width', value: val });
              break;
            case 'height':
              newDeclarations.push({ type: 'declaration', property: '-fx-pref-height', value: val });
              newDeclarations.push({ type: 'declaration', property: '-fx-min-height', value: val });
              newDeclarations.push({ type: 'declaration', property: '-fx-max-height', value: val });
              break;
            case 'min-width':
            case 'max-width':
            case 'min-height':
            case 'max-height':
              newDeclarations.push({ type: 'declaration', property: `-fx-${prop}`, value: val });
              break;
            case 'top':
              newDeclarations.push({ type: 'declaration', property: '-fx-translate-y', value: val });
              break;
            case 'bottom':
              newDeclarations.push({ type: 'declaration', property: '-fx-translate-y', value: invertValue(val) });
              break;
            case 'left':
              newDeclarations.push({ type: 'declaration', property: '-fx-translate-x', value: val });
              break;
            case 'right':
              newDeclarations.push({ type: 'declaration', property: '-fx-translate-x', value: invertValue(val) });
              break;
            case 'z-index': {
              const zIndex = parseFloat(val);
              if (!isNaN(zIndex)) {
                newDeclarations.push({ type: 'declaration', property: '-fx-view-order', value: String(-zIndex) });
              }
              break;
            }
            case 'transform':
              if (val.includes('translateX')) {
                const match = val.match(/translateX\(([^)]+)\)/);
                if (match) newDeclarations.push({ type: 'declaration', property: '-fx-translate-x', value: match[1] });
              }
              if (val.includes('translateY')) {
                const match = val.match(/translateY\(([^)]+)\)/);
                if (match) newDeclarations.push({ type: 'declaration', property: '-fx-translate-y', value: match[1] });
              }
              if (val.includes('translate(')) {
                const match = val.match(/translate\(([^,]+)(?:,\s*([^)]+))?\)/);
                if (match) {
                  newDeclarations.push({ type: 'declaration', property: '-fx-translate-x', value: match[1] });
                  if (match[2]) newDeclarations.push({ type: 'declaration', property: '-fx-translate-y', value: match[2] });
                }
              }
              if (val.includes('rotate')) {
                const match = val.match(/rotate\(([^)]+)\)/);
                if (match) {
                  const deg = match[1].replace('deg', '').trim();
                  newDeclarations.push({ type: 'declaration', property: '-fx-rotate', value: deg });
                }
              }
              if (val.includes('scaleX')) {
                const match = val.match(/scaleX\(([^)]+)\)/);
                if (match) newDeclarations.push({ type: 'declaration', property: '-fx-scale-x', value: match[1] });
              }
              if (val.includes('scaleY')) {
                const match = val.match(/scaleY\(([^)]+)\)/);
                if (match) newDeclarations.push({ type: 'declaration', property: '-fx-scale-y', value: match[1] });
              }
              if (val.includes('scale(')) {
                const match = val.match(/scale\(([^,]+)(?:,\s*([^)]+))?\)/);
                if (match) {
                  newDeclarations.push({ type: 'declaration', property: '-fx-scale-x', value: match[1] });
                  newDeclarations.push({ type: 'declaration', property: '-fx-scale-y', value: match[2] || match[1] });
                }
              }
              break;
            case 'border-radius':
              newDeclarations.push({ type: 'declaration', property: '-fx-background-radius', value: val });
              newDeclarations.push({ type: 'declaration', property: '-fx-border-radius', value: val });
              break;
            case 'border': {
              if (val.startsWith('-')) {
                newDeclarations.push({ type: 'declaration', property: '-fx-border-color', value: val });
                break;
              }
              const parts = val.split(' ');
              let width = '1px', style = 'solid', color = 'black';
              parts.forEach((p: string) => {
                if (p.match(/px|em|rem|%/)) width = p;
                else if (p.match(/solid|dashed|dotted|none/)) style = p;
                else color = p;
              });
              newDeclarations.push({ type: 'declaration', property: '-fx-border-width', value: width });
              newDeclarations.push({ type: 'declaration', property: '-fx-border-style', value: style });
              newDeclarations.push({ type: 'declaration', property: '-fx-border-color', value: color });
              break;
            }
            case 'border-width':
            case 'border-color':
            case 'border-style':
              newDeclarations.push({ type: 'declaration', property: `-fx-${prop}`, value: val });
              break;
            case 'opacity':
              newDeclarations.push({ type: 'declaration', property: '-fx-opacity', value: val });
              break;
            case 'visibility':
              if (val === 'hidden') {
                newDeclarations.push({ type: 'declaration', property: '-fx-opacity', value: '0' });
              } else if (val === 'visible') {
                newDeclarations.push({ type: 'declaration', property: '-fx-opacity', value: '1' });
              }
              break;
            case 'cursor':
              newDeclarations.push({ type: 'declaration', property: '-fx-cursor', value: val });
              break;
            case 'text-align':
              newDeclarations.push({ 
                type: 'declaration', 
                property: '-fx-alignment', 
                value: val === 'center' ? 'CENTER' : val === 'right' ? 'CENTER_RIGHT' : 'CENTER_LEFT' 
              });
              break;
            case 'box-shadow':
              newDeclarations.push({ type: 'declaration', property: '-fx-effect', value: convertBoxShadow(val) });
              break;
            case 'clip':
              if (val.replace(/\s/g, '').includes('rect(0,0,0,0)')) {
                newDeclarations.push({ type: 'declaration', property: '-fx-opacity', value: '0' });
              } else {
                newDeclarations.push({ type: 'comment', comment: ` Unsupported property: ${prop}: ${val}; ` });
              }
              break;
            case 'position':
              newDeclarations.push({ type: 'comment', comment: ` Unsupported property: ${prop}: ${val}; (JavaFX uses layout panes instead of CSS positioning) ` });
              break;
            case 'margin':
            case 'margin-top':
            case 'margin-right':
            case 'margin-bottom':
            case 'margin-left':
              newDeclarations.push({ type: 'comment', comment: ` Unsupported property: ${prop}: ${val}; (JavaFX uses layout-specific margins like HBox.margin) ` });
              break;
            case 'overflow':
              newDeclarations.push({ type: 'comment', comment: ` Unsupported property: ${prop}: ${val}; (JavaFX handles clipping differently) ` });
              break;
            case 'display':
              if (val === 'none') {
                newDeclarations.push({ type: 'declaration', property: '-fx-opacity', value: '0' });
                newDeclarations.push({ type: 'comment', comment: ` Note: display: none only hides visually in JavaFX CSS. Use visible="false" managed="false" in code for true removal. ` });
              } else {
                newDeclarations.push({ type: 'comment', comment: ` Unsupported property: ${prop}: ${val}; (Use visible="false" managed="false" in FXML/Code) ` });
              }
              break;
            case 'align-items':
            case 'justify-content': {
              let fxVal = 'CENTER';
              if (val.includes('start')) fxVal = 'TOP_LEFT';
              if (val.includes('end')) fxVal = 'BOTTOM_RIGHT';
              newDeclarations.push({ type: 'declaration', property: '-fx-alignment', value: fxVal });
              break;
            }
            case 'gap':
              newDeclarations.push({ type: 'declaration', property: '-fx-spacing', value: val });
              break;
            case 'fill':
            case 'stroke':
            case 'stroke-width':
              newDeclarations.push({ type: 'declaration', property: `-fx-${prop}`, value: val });
              break;
            default:
              // Add a comment for unsupported properties instead of silently dropping them
              newDeclarations.push({ type: 'comment', comment: ` Unsupported property: ${prop}: ${val}; ` });
              break;
          }
        });
        
        rule.declarations = newDeclarations;
      }
    });

    // Remove rules that have no declarations left
    ast.stylesheet.rules = ast.stylesheet.rules.filter((rule: any) => {
      if (rule.type === 'rule') {
        const hasValidDeclaration = rule.declarations?.some((decl: any) => decl.type === 'declaration');
        return hasValidDeclaration;
      }
      return true;
    });

    return css.stringify(ast);
  } catch (e: any) {
    throw new Error(`Error de sintaxis CSS: ${e.message}`);
  }
}
