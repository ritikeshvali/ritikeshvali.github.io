#!/bin/bash
# Run in Azure Cloud Shell: curl -sL https://raw.githubusercontent.com/ritikeshvali/ritikeshvali.github.io/master/reelq/update-vm.sh | bash
echo "Updating reels-vm, this takes about a minute..."
curl -fsSL https://raw.githubusercontent.com/ritikeshvali/ritikeshvali.github.io/master/reelq/vm-update-inner.sh -o /tmp/vm-update-inner.sh || { echo "could not download the update"; exit 1; }
az vm run-command invoke -g reels-rg -n reels-vm --command-id RunShellScript --scripts @/tmp/vm-update-inner.sh --query "value[0].message" -o tsv
