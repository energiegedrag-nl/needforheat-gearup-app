// Plain unit tests that need no React Native environment (e.g. src/lib/heatSignature).
module.exports = {
  rootDir: ".",
  testEnvironment: "node",
  testMatch: ["<rootDir>/src/lib/**/*.test.tsx"],
  // hyparquet is published as ES modules only: ts-jest turns it into CommonJS too (allowJs).
  transform: {
    "^.+\.[tj]sx?$": [
      "ts-jest",
      {
        diagnostics: false,
        tsconfig: {
          jsx: "react",
          esModuleInterop: true,
          resolveJsonModule: true,
          module: "commonjs",
          target: "es2020",
          allowJs: true,
        },
      },
    ],
  },
  transformIgnorePatterns: ["/node_modules/(?!hyparquet/)"],
};
