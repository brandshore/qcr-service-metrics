# Kubernetes and Helm

## Useful commands

```bash
az aks get-credentials --resource-group qcr-rg-website-aks-cluster-sc-s --name qcr-aks-cluster-website-sc-s
kubectl get pods -n metrics
kubectl delete namespace metrics

# Apply changes to the cluster
helm upgrade \
  --install metrics oci://qcracrscs.azurecr.io/helm/qcr-base-chart \
  --version 0.3.0 \
  --values ./helm/values-staging.yaml \
  --namespace metrics \
  --create-namespace

# Force changes
helm upgrade metrics oci://qcracrscs.azurecr.io/helm/qcr-base-chart \
  --version 0.3.0 \
  --values ./helm/values-staging.yaml \
  --namespace metrics && kubectl rollout restart deployment/metrics -n metrics

kubectl logs <POD-NAME> -n metrics
kubectl describe pod <POD-NAME> -n metrics
kubectl port-forward service/metrics 3000:3000 -n metrics
```