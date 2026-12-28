// QR Model 2, versão 8-L, modo byte. Dois blocos de 97 bytes + 24 de correção.
// A máscara 0 alterna módulos adjacentes. Nenhum serviço externo recebe o token.
const tamanho = 49

function produto(a: number, b: number) {
  let p = 0
  for (; b; b >>= 1) {
    if (b & 1) p ^= a
    a <<= 1
    if (a & 256) a ^= 0x11d
  }
  return p
}

function correcao(bloco: number[]) {
  const divisor = Array<number>(24).fill(0)
  divisor[23] = 1
  let raiz = 1
  for (let i = 0; i < 24; i++) {
    for (let j = 0; j < 24; j++) divisor[j] = produto(divisor[j],raiz) ^ (divisor[j+1] ?? 0)
    raiz = produto(raiz,2)
  }
  const resto = Array<number>(24).fill(0)
  for (const valor of bloco) {
    const fator = valor ^ resto.shift()!
    resto.push(0)
    divisor.forEach((d,i) => { resto[i] ^= produto(d,fator) })
  }
  return resto
}

function codificar(bytes: Uint8Array) {
  const dados = [0x40 | bytes.length >> 4]
  let anterior = bytes.length
  for (const b of bytes) {
    dados.push(((anterior & 15) << 4) | (b >> 4))
    anterior = b
  }
  dados.push((anterior & 15) << 4)
  for (let i = 0; dados.length < 194; i++) dados.push(i % 2 ? 0x11 : 0xec)
  const blocos = [dados.slice(0,97), dados.slice(97)]
  const [a,b] = blocos.map(bloco => bloco.concat(correcao(bloco)))
  return a.flatMap((n,i) => [n,b[i]])
}

export function matrizQr(url: string) {
  const bytes = new TextEncoder().encode(url)
  if (bytes.length > 192) return null
  const n = tamanho
  const matriz = Array.from({length:n}, () => Array<number>(n).fill(-1))
  function quadrado(x: number,y: number, raio: number) {
    for (let v = -raio; v <= raio; v++) for (let u = -raio; u <= raio; u++) {
      if (x+u < 0 || x+u >= n || y+v < 0 || y+v >= n) continue
      const d = Math.max(Math.abs(u),Math.abs(v))
      matriz[y+v][x+u] = Number(raio === 4 ? d !== 2 && d !== 4 : d !== 1)
    }
  }
  for (let i = 0; i < n; i++) matriz[6][i] = matriz[i][6] = 1 - i % 2
  quadrado(3,3,4)
  quadrado(n-4,3,4)
  quadrado(3,n-4,4)
  for (const x of [6,24,42]) for (const y of [6,24,42]) {
    if (x === 24 || y === 24 || (x === 42 && y === 42)) quadrado(x,y,2)
  }
  const formato = (i: number) => (0x77c4 >> i) & 1
  for (let i = 0; i < 8; i++) {
    matriz[i < 6 ? i : i+1][8] = formato(i)
    matriz[8][n-1-i] = formato(i)
  }
  for (let i = 8; i < 15; i++) {
    matriz[8][i === 8 ? 7 : 14-i] = formato(i)
    matriz[n-15+i][8] = formato(i)
  }
  matriz[n-8][8] = 1
  for (let i = 0; i < 18; i++) {
    const a = n-11 + i%3
    const b = Math.floor(i/3)
    matriz[a][b] = matriz[b][a] = (0x85bc >> i) & 1
  }
  const dados = codificar(bytes)
  let bit = 0
  let subir = true
  for (let direita = n-1; direita > 0; direita -= 2) {
    if (direita === 6) direita--
    for (let i = 0; i < n; i++) {
      const y = subir ? n-1-i : i
      for (const x of [direita, direita-1]) {
        if (matriz[y][x] !== -1) continue
        matriz[y][x] = ((dados[bit >> 3] >> (7 - bit%8)) & 1) ^ Number((x+y)%2 === 0)
        bit++
      }
    }
    subir = !subir
  }
  return matriz
}
