# Instalar o Blood e iniciar um projeto

Escrito para o **Blood 0.0.30**, em 1º de janeiro de 2027. Os comandos foram executados em Ubuntu 24.04 (x86-64). As instruções de macOS e Windows vêm da documentação oficial e não foram testadas aqui.

> O Blood está em pré-alfa: versões novas podem quebrar código antigo. Não use em produção.

## 1. Requisitos

| Sistema | Instale antes |
|---|---|
| Ubuntu/Debian | `sudo apt install clang lld curl git python3` (Clang 16+; 18+ em ARM) |
| macOS 15+ (Apple Silicon) | `xcode-select --install` e `brew install llvm lld` |
| Windows 10/11 | Use o Ubuntu no WSL2 e siga a linha do Ubuntu |

O `lld` traz o `wasm-ld`, necessário para gerar WebAssembly. Macs com Intel não têm versão pronta. Há suporte nativo ao Windows, mas experimental: veja o [guia oficial](https://github.com/anomalyco/blood/blob/dev/docs/windows-bootstrap.md).

## 2. Instalar

```sh
curl -fsSL -o install.sh https://raw.githubusercontent.com/anomalyco/blood/v0.0.30/tools/install/install.sh
less install.sh                  # opcional: leia antes de executar
sh install.sh --version 0.0.30
```

Coloque o comando no PATH. No macOS, troque `~/.bashrc` por `~/.zshrc`:

```sh
echo 'export PATH="$HOME/.blood/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
blood --version                  # blood 0.0.30
```

Informar `--version` evita a consulta à API do GitHub, que pode falhar com erro 403.

## 3. Criar um projeto

```sh
blood new ola
cd ola
blood check    # confere tipos e memória
blood test     # roda os testes
blood run      # mostra "hello from ola"
```

O nome do pacote usa letras, números e `_`. Por isso a pasta deste projeto é `animation-test`, e o pacote é `animation_test`.

Arquivos criados:

- `package.blood`: nome, versão, dependências e ponto de entrada.
- `main.blood`: o código, com uma função `main` e um teste.
- `AGENTS.md`: instruções para assistentes de IA.

## 4. A linguagem em um minuto

```blood
namespace ola

const VOLTAS: u64 = 3u64

@derive(Copy, Eq)
pub enum Humor { Calmo, Agitado }

fn velocidade(h: Humor) -> f32 {
    match h {
        .Calmo => 1.0
        .Agitado => 2.5
    }
}

test "agitado é mais rápido" {
    assert velocidade(.Agitado) > velocidade(.Calmo)
}
```

- O valor da última linha é o retorno da função.
- `mut` no parâmetro indica que a função altera o valor recebido.
- `needs { ... }` na assinatura lista o que a função acessa, como tela, arquivos ou rede.
- `blood guide` abre o manual no terminal; `blood guide ui` trata de interfaces.

## 5. Levar para o navegador

Uma página precisa de quatro partes, todas já montadas neste projeto:

1. Dependências `ui` e `ui.web` em `package.blood`.
2. Funções exportadas que o navegador chama (`src/frame.blood`).
3. Os arquivos JavaScript de `pkg/ui/web/js`, **da mesma versão** do compilador.
4. O arquivo `pkg/ui/linux/shaders.wgsl.inc`, copiado como `web/js/ui.wgsl`.

Para compilar:

```sh
blood build animation_test --target wasm32-unknown-unknown --emit cdylib --release -o web/surface.wasm
```

Para começar outra página, copie a pasta `animation-test` e troque `animation_test` em `package.blood`, `scripts/build.sh` e nos arquivos de `src/`.

## 6. Problemas comuns

| Sintoma | Solução |
|---|---|
| `blood: command not found` | Refaça o passo do PATH e abra outro terminal |
| Erro 403 ao instalar | Use `--version 0.0.30` |
| `wasm-ld` não encontrado | Instale o `lld` ou defina `BLOOD_WASM_LD=/caminho/do/wasm-ld` |
| No macOS, o Clang não gera `wasm32` | `export BLOOD_CC="$(brew --prefix llvm)/bin/clang"` |
| A página abre vazia | Use `scripts/serve.sh`; abrir o `index.html` com dois cliques não funciona |
| Aviso "Using Canvas 2D" no console | Normal: o navegador não tem WebGPU e usa a alternativa |

## 7. Trocar de versão

Depois de atualizar o Blood:

1. Mude a versão em `package.blood` e em `.github/workflows/pages.yml`.
2. Copie de novo os arquivos dos itens 3 e 4 da seção 5.
3. Rode `blood pkg lock`, `blood test` e `scripts/build.sh`.
