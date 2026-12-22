<script lang="ts">
  let count = $state(0);

  function addToBasket() {
    count += 1;
  }
</script>

<artui-button>
  <button type="button" onclick={addToBasket}>Add to basket</button>
</artui-button>
<p>In basket: {count}</p>
