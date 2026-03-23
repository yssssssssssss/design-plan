import fs from "node:fs";
import path from "node:path";
import { callJsonModel, readTextIfExists, renderTemplate } from "./lib/brief-model.mjs";
import { listKnowledgeFiles, readJson, writeJson } from "./lib/design-plan-utils.mjs";
import { normalizeDimensionOutput, normalizePalette } from "./lib/normalize-analysis.mjs";
import { generateMaterialThemeFromSeed } from "./lib/material-theme-generator.mjs";

export async function runAnalysisDimension({ skillDir, dimensionId, context, upstream = {}, historyDir }) {
  const dimDir = path.join(skillDir, "analysis", "dimensions", dimensionId);
  const system = readTextIfExists(path.join(dimDir, "prompt.system.md"));
  const userTemplate = readTextIfExists(path.join(dimDir, "prompt.user.md"));
  const schema = readJson(path.join(dimDir, "schema.json"), {});
  const sharedKnowledgeDir = path.join(skillDir, "analysis", "shared", "knowledge");
  const localKnowledgeDir = path.join(dimDir, "knowledge");
  const schemaRulesFile = path.join(skillDir, "analysis", "shared", "schema-rules.md");
  const knowledgeFiles = [schemaRulesFile, ...listKnowledgeFiles(sharedKnowledgeDir), ...listKnowledgeFiles(localKnowledgeDir)].filter(Boolean);
  const knowledgeText = knowledgeFiles
    .map((filePath) => `## ${path.basename(filePath)}\n${fs.readFileSync(filePath, "utf8").trim()}`)
    .join("\n\n");

  const user = renderTemplate(userTemplate, {
    contextJson: JSON.stringify({ ...context, upstream }, null, 2),
    knowledgeText,
    schemaJson: JSON.stringify(schema, null, 2),
  });

  const outputPath = path.join(historyDir, "analysis", `${dimensionId}.json`);
  const previousOutput = readJson(outputPath, null);

  try {
    let parsed;
    if (dimensionId === "color-strategy") {
      const colorSummarySchema = {
        colorReasoning: ["..."],
        paletteOptions: [
          {
            id: "user-intent",
            label: "从用户需求出发",
            analysisLens: "完全从用户需求出发",
            reasoning: ["..."],
            palette: {
              systemName: "...",
              designIntent: "...",
              colorIntent: {
                moods: ["..."],
                brandSignals: ["..."],
                direction: "..."
              },
              seedColor: {
                name: "...",
                hex: "#RRGGBB",
                oklch: "oklch(...)",
                reason: "..."
              },
              themeModel: {
                method: "Material Theme Builder / HCT-inspired",
                accessibility: "..."
              }
            }
          },
          {
            id: "commerce-intent",
            label: "结合电商销售特征",
            analysisLens: "用户需求结合电商销售特征",
            reasoning: ["..."],
            palette: {
              systemName: "...",
              designIntent: "...",
              colorIntent: {
                moods: ["..."],
                brandSignals: ["..."],
                direction: "..."
              },
              seedColor: {
                name: "...",
                hex: "#RRGGBB",
                oklch: "oklch(...)",
                reason: "..."
              },
              themeModel: {
                method: "Material Theme Builder / HCT-inspired",
                accessibility: "..."
              }
            }
          }
        ],
        selectedPaletteId: "user-intent"
      };
      const colorSummaryTemplate = [
        '分析该设计查询的动态色彩系统。',
        '只输出严格 JSON，不要 markdown，不要解释。',
        '不要输出 rolePalettes、lightScheme、darkScheme、cssVariables，这些会由系统基于 seedColor 本地生成。',
        '你只需要输出：colorReasoning、paletteOptions（两套）、selectedPaletteId。',
        '每套 palette 只保留：systemName、designIntent、colorIntent、seedColor、themeModel。',
        '必须输出两套方案：user-intent 与 commerce-intent。',
        'Context:\n{{contextJson}}',
        '\nKnowledge:\n{{knowledgeText}}',
        '\n按此 schema 返回严格 JSON：\n{{schemaJson}}',
      ].join('\n');
      const colorUser = renderTemplate(colorSummaryTemplate, {
        contextJson: JSON.stringify({ ...context, upstream }, null, 2),
        knowledgeText,
        schemaJson: JSON.stringify(colorSummarySchema, null, 2),
      });
      parsed = await callJsonModel({ system, user: colorUser, temperature: 0.3, maxTokens: 650 });
    } else {
      parsed = await callJsonModel({ system, user, temperature: 0.35, maxTokens: 900 });
    }

    let normalized = normalizeDimensionOutput(dimensionId, parsed);

    if (dimensionId === "color-strategy") {
      const paletteOptions = Array.isArray(normalized?.paletteOptions) ? normalized.paletteOptions : [];
      const hydratedOptions = paletteOptions.map((option) => {
        const seedHex = option?.palette?.seedColor?.hex;
        const generatedTheme = generateMaterialThemeFromSeed(seedHex);
        return {
          ...option,
          palette: normalizePalette({
            ...option?.palette,
            rolePalettes: generatedTheme.rolePalettes,
            lightScheme: generatedTheme.lightScheme,
            darkScheme: generatedTheme.darkScheme,
            cssVariables: generatedTheme.cssVariables,
            themeModel: {
              ...option?.palette?.themeModel,
              method: option?.palette?.themeModel?.method || "Material Theme Builder / HCT-inspired",
            },
          }),
        };
      });
      const selectedId = normalized?.selectedPaletteId || hydratedOptions[0]?.id;
      const activeOption = hydratedOptions.find((item) => item.id === selectedId) || hydratedOptions[0];
      normalized = {
        ...normalized,
        paletteOptions: hydratedOptions,
        selectedPaletteId: selectedId,
        palette: normalizePalette(activeOption?.palette),
      };
    }

    writeJson(outputPath, normalized);
    return { ok: true, data: normalized };
  } catch (error) {
    const hasUsablePrevious = previousOutput && typeof previousOutput === 'object' && !previousOutput._error;
    if (hasUsablePrevious) {
      const previousNormalized = normalizeDimensionOutput(dimensionId, previousOutput);
      const recovered = {
        ...previousNormalized,
        _warning: `Recovered previous successful output after rerun failed: ${String(error?.message || error)}`,
      };
      writeJson(outputPath, recovered);
      return { ok: true, data: recovered };
    }

    const fallback = {
      _error: String(error?.message || error),
      _dimension: dimensionId,
    };
    writeJson(outputPath, fallback);
    return { ok: false, data: fallback };
  }
}
