# Step 14: the worker's computer. Node, the approved scripts, and an empty working folder. No key, no package manager
# step, nothing downloaded when it runs. The scripts belong to root, so a job can't change them; jobs run as "node".
FROM node:24-trixie-slim
COPY --chown=root:root computer/jobs/ /opt/jobs/
RUN echo '{"type":"module"}' > /opt/jobs/package.json && chmod -R a-w /opt/jobs && mkdir /work && chown node:node /work
CMD ["sleep", "infinity"]
