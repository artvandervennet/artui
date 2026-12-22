<script lang="ts">
  let done = $state(0);
  let timer: ReturnType<typeof setInterval> | undefined;

  // A stand-in for an upload: one file every 600 ms.
  function upload() {
    clearInterval(timer);
    done = 0;
    timer = setInterval(() => {
      done += 1;
      if (done === 8) clearInterval(timer);
    }, 600);
  }
</script>

<button type="button" onclick={upload}>Upload 8 files</button>

<label for="upload">Uploading files</label>
<artui-progress>
  <progress id="upload" max="8" value={done}></progress>
  <span data-artui-value>{done} of 8 files</span>
</artui-progress>
