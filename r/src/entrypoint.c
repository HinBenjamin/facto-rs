// Hands the initialisation over to the Rust library.
void R_init_factorust_extendr(void *dll);

void R_init_factorust(void *dll) { R_init_factorust_extendr(dll); }
