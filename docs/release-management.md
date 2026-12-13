# Release Management

## Semantic versioning
- MAJOR: incompatible changes.
- MINOR: backward-compatible features.
- PATCH: backward-compatible fixes.

## Release checklist
- [ ] Reviewed changes merged.
- [ ] CI checks passed.
- [ ] Automated tests recorded.
- [ ] Migrations reviewed.
- [ ] Deployment configuration reviewed.
- [ ] Secrets excluded.
- [ ] Limitations documented.
- [ ] Release notes prepared.
- [ ] Annotated release tag created.
- [ ] Deployment health verified.

## Annotated tag example
git tag -a v1.0.0 -m "InsureCore release v1.0.0"

Push tags only after approval and remote verification.

## Recovery
Document failure symptoms, data impact, recovery steps and validation.
Do not delete persistent database volumes as a routine rollback method.
