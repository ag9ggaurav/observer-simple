#!/bin/bash
# Generate TLS certificates for OTel Gateway NodePort service
# Usage: ./generate-tls-certs.sh [optional-custom-cn]

set -e

NAMESPACE="custom-metrics"
SECRET_NAME="otel-gateway-tls"
CERT_DIR="./tls-certs"
DAYS_VALID=365

# Common Name (can be IP or localhost)
CN="${1:-localhost}"

echo "🔐 Generating TLS certificates for OTel Gateway..."
echo "   Common Name: ${CN}"
echo "   Valid for: ${DAYS_VALID} days"
echo ""

# Create directory for certificates
mkdir -p ${CERT_DIR}

# Generate private key
echo "📝 Step 1: Generating private key..."
openssl genrsa -out ${CERT_DIR}/tls.key 2048

# Generate certificate signing request (CSR)
echo "📝 Step 2: Generating certificate signing request..."
openssl req -new \
  -key ${CERT_DIR}/tls.key \
  -out ${CERT_DIR}/tls.csr \
  -subj "/CN=${CN}/O=ObserveSimple"

# Generate self-signed certificate with SAN
echo "📝 Step 3: Generating self-signed certificate..."
cat > ${CERT_DIR}/san.cnf <<EOF
[req]
distinguished_name = req_distinguished_name
x509_extensions = v3_req
prompt = no

[req_distinguished_name]
CN = ${CN}
O = ObserveSimple

[v3_req]
keyUsage = keyEncipherment, dataEncipherment
extendedKeyUsage = serverAuth
subjectAltName = @alt_names

[alt_names]
DNS.1 = localhost
DNS.2 = *.localhost
DNS.3 = otel-collector-gateway
DNS.4 = otel-collector-gateway.${NAMESPACE}
DNS.5 = otel-collector-gateway.${NAMESPACE}.svc
DNS.6 = otel-collector-gateway.${NAMESPACE}.svc.cluster.local
IP.1 = 127.0.0.1
IP.2 = ::1
EOF

openssl x509 -req \
  -in ${CERT_DIR}/tls.csr \
  -signkey ${CERT_DIR}/tls.key \
  -out ${CERT_DIR}/tls.crt \
  -days ${DAYS_VALID} \
  -extensions v3_req \
  -extfile ${CERT_DIR}/san.cnf

echo "✅ Certificates generated in ${CERT_DIR}/"
echo ""

# Create or update Kubernetes secret
echo "🚀 Creating/updating Kubernetes TLS secret..."
kubectl create secret tls ${SECRET_NAME} \
  --cert=${CERT_DIR}/tls.crt \
  --key=${CERT_DIR}/tls.key \
  --namespace=${NAMESPACE} \
  --dry-run=client -o yaml | kubectl apply -f -

echo ""
echo "✅ TLS secret '${SECRET_NAME}' created/updated in namespace '${NAMESPACE}'"
echo ""
echo "📋 Next steps:"
echo "   1. Deploy/upgrade Helm chart:"
echo "      helm upgrade custom-metrics-infra ./helm -n ${NAMESPACE}"
echo ""
echo "   2. Get the NodePort service details:"
echo "      kubectl get svc otel-collector-gateway -n ${NAMESPACE}"
echo ""
echo "   3. Get your node IP (for external access):"
echo "      kubectl get nodes -o wide"
echo ""
echo "   4. Send metrics to:"
echo "      gRPC: https://<node-ip>:30317"
echo "      HTTP: https://<node-ip>:30318/v1/metrics"
echo ""
echo "   5. For local testing (localhost):"
echo "      gRPC: https://localhost:30317"
echo "      HTTP: https://localhost:30318/v1/metrics"
echo ""
echo "   Note: Use -k or --insecure flag with curl for self-signed certs"
echo ""
