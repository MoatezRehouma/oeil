FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json /app/

RUN npm install --no-cache --legacy-peer-deps

COPY . /app/

# Ensure that the configuration exists in angular.json
RUN npm run build -- --configuration=production

FROM nginx:alpine AS nginx

COPY --from=builder /app/dist/nadhra-front/browser /usr/share/nginx/html

COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
