ARG NODE_VERSION=20.10
ARG LINUX_VERSION=alpine3.19

FROM node:${NODE_VERSION}-${LINUX_VERSION}

RUN apk update \
    && apk upgrade && apk add \
    openssh-client \
    git \
    docker-cli \
    docker-compose \
    docker-cli-buildx

RUN npm install -g @nestjs/cli