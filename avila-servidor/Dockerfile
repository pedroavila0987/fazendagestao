FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY servidor ./servidor
COPY banco ./banco
COPY publico ./publico
RUN mkdir dados && chown node:node dados
USER node
ENV HOST=0.0.0.0 PORTA=3000 PASTA_DADOS=dados
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=4s CMD wget -qO- http://127.0.0.1:3000/api/saude || exit 1
CMD ["node","servidor/iniciar.mjs"]
