// Resolve @kabelsalat/core to its ESM build. The package "main" points at a
// CJS bundle that Node cannot link against @kabelsalat/lib's named imports.
export async function resolve(specifier, context, nextResolve) {
  if (specifier === '@kabelsalat/core') {
    return nextResolve('@kabelsalat/core/dist/index.mjs', context);
  }
  return nextResolve(specifier, context);
}
